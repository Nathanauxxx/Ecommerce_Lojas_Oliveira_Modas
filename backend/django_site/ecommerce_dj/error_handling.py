import json
import logging
from typing import Any

from django.http import JsonResponse

from .logging_utils import get_request_id

logger = logging.getLogger("app.errors")

DEFAULT_ERROR_MESSAGES = {
    400: "Dados invalidos. Revise as informacoes e tente novamente.",
    401: "Sua sessao expirou. Faca login novamente.",
    403: "Voce nao tem permissao para realizar esta acao.",
    404: "Recurso nao encontrado.",
    409: "Conflito de dados. Revise as informacoes e tente novamente.",
    429: "Muitas tentativas. Aguarde um instante e tente novamente.",
    500: "Erro interno no servidor. Tente novamente em alguns instantes.",
}

STATUS_TO_CODE = {
    400: "validation_error",
    401: "authentication_failed",
    403: "permission_denied",
    404: "not_found",
    409: "conflict",
    429: "rate_limited",
    500: "internal_server_error",
}


def _extract_message_and_details(raw_data: Any) -> tuple[str | None, Any | None]:
    if isinstance(raw_data, dict):
        detail = raw_data.get("detail")
        if isinstance(detail, str) and detail.strip():
            return detail.strip(), None

        non_field = raw_data.get("non_field_errors")
        if isinstance(non_field, list) and non_field:
            first = non_field[0]
            if isinstance(first, str) and first.strip():
                return first.strip(), raw_data

        for value in raw_data.values():
            if isinstance(value, list) and value:
                first = value[0]
                if isinstance(first, str) and first.strip():
                    return first.strip(), raw_data
            if isinstance(value, str) and value.strip():
                return value.strip(), raw_data

        return None, raw_data if raw_data else None

    if isinstance(raw_data, list) and raw_data:
        first = raw_data[0]
        if isinstance(first, str) and first.strip():
            return first.strip(), raw_data
        return None, raw_data

    if isinstance(raw_data, str) and raw_data.strip():
        return raw_data.strip(), None

    return None, None


def _infer_error_code(status_code: int, message: str) -> str:
    lowered = (message or "").lower()
    if "estoque insuficiente" in lowered:
        return "out_of_stock"
    if "pagamento" in lowered and (
        "recus" in lowered or "nao concluido" in lowered or "falha" in lowered
    ):
        return "payment_declined"

    if status_code >= 500:
        return STATUS_TO_CODE[500]
    return STATUS_TO_CODE.get(status_code, "api_error")


def build_error_payload(
    *,
    status_code: int,
    code: str,
    message: str,
    request=None,
    details: Any | None = None,
) -> dict[str, Any]:
    request_id = getattr(request, "request_id", "") or get_request_id()
    payload: dict[str, Any] = {
        "detail": message,
        "error": {
            "code": code,
            "message": message,
            "request_id": request_id or "-",
        },
    }
    if details is not None and status_code < 500:
        payload["error"]["details"] = details
    return payload


def normalize_error_payload(
    status_code: int, raw_data: Any, request=None
) -> dict[str, Any]:
    if isinstance(raw_data, dict) and isinstance(raw_data.get("error"), dict):
        error_obj = dict(raw_data["error"])
        message = (
            error_obj.get("message")
            or raw_data.get("detail")
            or DEFAULT_ERROR_MESSAGES.get(status_code)
            or DEFAULT_ERROR_MESSAGES[500]
        )
        code = error_obj.get("code") or _infer_error_code(status_code, str(message))
        details = error_obj.get("details")
        return build_error_payload(
            status_code=status_code,
            code=code,
            message=str(message),
            request=request,
            details=details,
        )

    extracted_message, details = _extract_message_and_details(raw_data)
    fallback = (
        DEFAULT_ERROR_MESSAGES[500]
        if status_code >= 500
        else DEFAULT_ERROR_MESSAGES.get(status_code, DEFAULT_ERROR_MESSAGES[500])
    )
    message = extracted_message or fallback
    code = _infer_error_code(status_code, message)

    if status_code >= 500:
        details = None

    return build_error_payload(
        status_code=status_code,
        code=code,
        message=message,
        request=request,
        details=details,
    )


class ApiErrorResponseMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        try:
            response = self.get_response(request)
        except Exception:
            if request.path.startswith("/api/"):
                logger.exception(
                    "api.unhandled_exception",
                    extra={"path": request.path, "method": request.method},
                )
                payload = build_error_payload(
                    status_code=500,
                    code=STATUS_TO_CODE[500],
                    message=DEFAULT_ERROR_MESSAGES[500],
                    request=request,
                )
                return JsonResponse(payload, status=500)
            raise

        if not request.path.startswith("/api/"):
            return response

        if response.status_code < 400:
            return response

        payload = normalize_error_payload(
            status_code=response.status_code,
            raw_data=self._extract_response_data(response),
            request=request,
        )
        return self._json_response_from_original(response, payload)

    def _extract_response_data(self, response) -> Any:
        if hasattr(response, "data"):
            return response.data

        content_type = (response.get("Content-Type") or "").lower()
        if "application/json" not in content_type:
            return {}
        try:
            return json.loads(response.content.decode("utf-8"))
        except Exception:
            return {}

    def _json_response_from_original(self, original_response, payload: dict[str, Any]):
        new_response = JsonResponse(payload, status=original_response.status_code)
        for key, value in original_response.items():
            if key.lower() not in {"content-length", "content-type"}:
                new_response[key] = value
        return new_response
