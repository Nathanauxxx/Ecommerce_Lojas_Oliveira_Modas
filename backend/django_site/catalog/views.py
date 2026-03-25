import json
import logging
import os
from pathlib import Path
from uuid import uuid4

import requests
from asgiref.sync import sync_to_async
from django.contrib.auth import get_user_model
from django.core.files.storage import default_storage
from django.core.mail import send_mail
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from drf_spectacular.utils import OpenApiExample, extend_schema
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .auth_utils import serialize_auth_user, set_refresh_cookie
from .models import Order, OrderItem, PaymentMethod, Product, ProductVariant
from .permissions import IsCatalogOperatorOrAbove, IsManagerOrAdmin
from .serializers import (
    AdminImageUploadResponseSerializer,
    AdminProductSerializer,
    AdminVariantStockSerializer,
    ErrorResponseSerializer,
    OrderRequestSerializer,
    OrderResponseSerializer,
    PaymentMethodSerializer,
    ProductListSerializer,
    ProductSerializer,
    RegisterUserResponseSerializer,
    RegisterUserSerializer,
    UpdateUserProfileSerializer,
    UserProfileSerializer,
)

logger = logging.getLogger("catalog")


def _get_product_variants(product: Product, include_inactive: bool = False):
    variants = getattr(product, "prefetched_variants", None)
    if variants is None:
        variants = product.variants.all().order_by("sort_order", "size")
    if include_inactive:
        return list(variants)
    return [variant for variant in variants if variant.is_active]


def _serialize_admin_product(product: Product):
    variants = _get_product_variants(product, include_inactive=True)
    active_sizes = [variant.size for variant in variants if variant.is_active]
    available_stock = sum(
        max(variant.stock_quantity, 0) for variant in variants if variant.is_active
    )
    return {
        "id": product.id,
        "product_code": product.product_code,
        "name": product.name,
        "price": product.price,
        "category": product.category,
        "colors": list(product.colors or []),
        "tag": product.tag,
        "image": product.image,
        "description": product.description,
        "is_active": product.is_active,
        "sort_order": product.sort_order,
        "sizes": active_sizes,
        "available_stock": available_stock,
        "in_stock": available_stock > 0 and product.is_active,
        "variants": [
            {
                "id": variant.id,
                "size": variant.size,
                "stock_quantity": variant.stock_quantity,
                "is_active": variant.is_active,
                "sort_order": variant.sort_order,
            }
            for variant in variants
        ],
    }


def _sync_product_sizes(product: Product):
    product.sizes = [
        variant.size
        for variant in product.variants.filter(is_active=True).order_by(
            "sort_order", "size"
        )
    ]
    product.save(update_fields=["sizes", "updated_at"])


def _save_product_from_validated_data(
    validated_data, *, product: Product | None = None
):
    variants_data = validated_data.pop("variants", None)
    validated_data.pop("sizes", None)

    if product is None:
        validated_data.setdefault("colors", [])
        validated_data.setdefault("tag", "")
        validated_data.setdefault("sort_order", 0)
        validated_data.setdefault("is_active", True)
        product = Product.objects.create(**validated_data, sizes=[])
    else:
        for field, value in validated_data.items():
            setattr(product, field, value)
        product.save()

    if variants_data is not None:
        existing_variants = {variant.id: variant for variant in product.variants.all()}
        kept_variant_ids = set()

        for variant_data in variants_data:
            variant_id = variant_data.get("id")
            variant_payload = {
                "size": variant_data["size"],
                "stock_quantity": variant_data["stock_quantity"],
                "is_active": variant_data["is_active"],
                "sort_order": variant_data["sort_order"],
            }
            if variant_id is not None:
                variant = existing_variants.get(variant_id)
                if not variant:
                    raise ValueError("Variante informada nao pertence ao produto.")
                for field, value in variant_payload.items():
                    setattr(variant, field, value)
                variant.save()
                kept_variant_ids.add(variant.id)
                continue

            variant = ProductVariant.objects.create(product=product, **variant_payload)
            kept_variant_ids.add(variant.id)

        product.variants.exclude(id__in=kept_variant_ids).delete()

    _sync_product_sizes(product)
    product.prefetched_variants = list(
        product.variants.all().order_by("sort_order", "size")
    )
    return product


def _serialize_payment_method(payment_method: PaymentMethod | None):
    if not payment_method:
        return {
            "payment_method": "",
            "payment_method_label": "",
            "payment_status": Order.PAYMENT_STATUS_PENDING,
            "payment_instructions": "",
            "payment_target": "",
        }

    return {
        "payment_method": payment_method.code,
        "payment_method_label": payment_method.name,
        "payment_status": Order.PAYMENT_STATUS_AWAITING,
        "payment_instructions": payment_method.instructions,
        "payment_target": payment_method.account_target,
    }


def _serialize_order(order_obj: Order):
    items = [
        {
            "id": item.product_id,
            "name": item.product_name,
            "size": item.selected_size,
            "qty": item.qty,
            "unit_price": item.unit_price,
        }
        for item in order_obj.items.all()
    ]
    payment_payload = _serialize_payment_method(order_obj.payment_method)
    payment_payload["payment_status"] = order_obj.payment_status
    return {
        "id": order_obj.order_code,
        "created_at": order_obj.created_at.isoformat().replace("+00:00", "Z"),
        "updated_at": order_obj.updated_at.isoformat().replace("+00:00", "Z"),
        "order_status": order_obj.order_status,
        "canceled_at": (
            order_obj.canceled_at.isoformat().replace("+00:00", "Z")
            if order_obj.canceled_at
            else None
        ),
        "payment_provider": order_obj.payment_provider,
        "payment_reference": order_obj.payment_reference,
        "payment_checkout_url": order_obj.payment_checkout_url,
        "customer_name": order_obj.customer_name,
        "customer_email": order_obj.customer_email,
        "customer_phone": order_obj.customer_phone,
        "customer_whatsapp": order_obj.customer_whatsapp,
        "shipping_postal_code": order_obj.shipping_postal_code,
        "shipping_state": order_obj.shipping_state,
        "shipping_city": order_obj.shipping_city,
        "shipping_address_line1": order_obj.shipping_address_line1,
        "shipping_address_line2": order_obj.shipping_address_line2,
        "shipping_reference": order_obj.shipping_reference,
        "customer_notes": order_obj.customer_notes,
        "items": items,
        "subtotal": order_obj.subtotal,
        "shipping": order_obj.shipping,
        "discount": order_obj.discount,
        "total": order_obj.total,
        **payment_payload,
    }


@api_view(["GET"])
@permission_classes([AllowAny])
@extend_schema(
    responses={200: ProductListSerializer},
    description="Lista todos os produtos ativos cadastrados no admin.",
)
def list_products(request):
    products = (
        Product.objects.filter(is_active=True)
        .prefetch_related("variants")
        .order_by("sort_order", "name")
    )
    for product in products:
        product.prefetched_variants = [
            variant for variant in product.variants.all() if variant.is_active
        ]
    return Response({"items": ProductSerializer(products, many=True).data})


@api_view(["GET"])
@permission_classes([AllowAny])
@extend_schema(
    responses={200: ProductSerializer, 404: ErrorResponseSerializer},
    description="Retorna o detalhe de um produto ativo pelo codigo.",
)
def get_product(request, product_id: str):
    product = (
        Product.objects.filter(product_code=product_id, is_active=True)
        .prefetch_related("variants")
        .first()
    )
    if not product:
        return Response(
            {"detail": "Produto nao encontrado"}, status=status.HTTP_404_NOT_FOUND
        )
    product.prefetched_variants = [
        variant for variant in product.variants.all() if variant.is_active
    ]
    return Response(ProductSerializer(product).data)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated, IsManagerOrAdmin])
@extend_schema(
    request=AdminProductSerializer,
    responses={
        200: AdminProductSerializer(many=True),
        201: AdminProductSerializer,
        400: ErrorResponseSerializer,
    },
    description="Lista todos os produtos para administracao ou cria um novo produto com variantes.",
)
def manage_admin_products(request):
    if request.method == "GET":
        products = list(
            Product.objects.prefetch_related("variants").order_by("sort_order", "name")
        )
        for product in products:
            product.prefetched_variants = list(
                product.variants.all().order_by("sort_order", "size")
            )
        return Response([_serialize_admin_product(product) for product in products])

    serializer = AdminProductSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    product_code = serializer.validated_data["product_code"]
    if Product.objects.filter(product_code__iexact=product_code).exists():
        return Response(
            {"detail": "Ja existe um produto com esse codigo."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        with transaction.atomic():
            product = _save_product_from_validated_data(serializer.validated_data)
    except ValueError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    return Response(_serialize_admin_product(product), status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated, IsManagerOrAdmin])
@extend_schema(
    request=AdminProductSerializer,
    responses={
        200: AdminProductSerializer,
        204: None,
        400: ErrorResponseSerializer,
        404: ErrorResponseSerializer,
    },
    description="Consulta, edita parcialmente ou remove um produto para administracao.",
)
def manage_admin_product_detail(request, product_id: str):
    product = (
        Product.objects.filter(product_code=product_id)
        .prefetch_related("variants")
        .first()
    )
    if not product:
        return Response(
            {"detail": "Produto nao encontrado"}, status=status.HTTP_404_NOT_FOUND
        )

    if request.method == "GET":
        product.prefetched_variants = list(
            product.variants.all().order_by("sort_order", "size")
        )
        return Response(_serialize_admin_product(product))

    if request.method == "DELETE":
        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = AdminProductSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    product_code = serializer.validated_data.get("product_code")
    if (
        product_code
        and Product.objects.filter(product_code__iexact=product_code)
        .exclude(pk=product.pk)
        .exists()
    ):
        return Response(
            {"detail": "Ja existe um produto com esse codigo."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        with transaction.atomic():
            product = _save_product_from_validated_data(
                serializer.validated_data, product=product
            )
    except ValueError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    return Response(_serialize_admin_product(product))


@api_view(["PATCH"])
@permission_classes([IsAuthenticated, IsCatalogOperatorOrAbove])
@extend_schema(
    request=AdminVariantStockSerializer,
    responses={
        200: AdminProductSerializer,
        400: ErrorResponseSerializer,
        404: ErrorResponseSerializer,
    },
    description="Atualiza estoque e status de uma variante especifica.",
)
def update_admin_variant_stock(request, product_id: str, variant_id: int):
    product = (
        Product.objects.filter(product_code=product_id)
        .prefetch_related("variants")
        .first()
    )
    if not product:
        return Response(
            {"detail": "Produto nao encontrado"}, status=status.HTTP_404_NOT_FOUND
        )

    variant = product.variants.filter(pk=variant_id).first()
    if not variant:
        return Response(
            {"detail": "Variante nao encontrada"}, status=status.HTTP_404_NOT_FOUND
        )

    serializer = AdminVariantStockSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    validated = serializer.validated_data
    if "stock_quantity" in validated:
        variant.stock_quantity = validated["stock_quantity"]
    if "is_active" in validated:
        variant.is_active = validated["is_active"]
    variant.save()
    _sync_product_sizes(product)
    product.prefetched_variants = list(
        product.variants.all().order_by("sort_order", "size")
    )
    return Response(_serialize_admin_product(product))


@api_view(["POST"])
@permission_classes([IsAuthenticated, IsCatalogOperatorOrAbove])
@extend_schema(
    responses={200: AdminImageUploadResponseSerializer, 400: ErrorResponseSerializer},
    description="Recebe uma imagem para uso em produtos e retorna a URL publica local.",
)
def upload_admin_product_image(request):
    image_file = request.FILES.get("file")
    if not image_file:
        return Response(
            {"detail": "Envie um arquivo de imagem em 'file'."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    content_type = (getattr(image_file, "content_type", "") or "").lower()
    if not content_type.startswith("image/"):
        return Response(
            {"detail": "O arquivo enviado precisa ser uma imagem."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    suffix = Path(image_file.name or "").suffix.lower() or ".jpg"
    if suffix not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        return Response(
            {"detail": "Formato de imagem nao suportado."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    storage_path = default_storage.save(f"products/{uuid4().hex}{suffix}", image_file)
    file_url = default_storage.url(storage_path)
    return Response({"url": request.build_absolute_uri(file_url)})


def _send_welcome_email(user):
    if not user.email:
        return
    first_name = (user.first_name or user.username or "cliente").strip()
    send_mail(
        "Sua conta na NOMA Studio foi criada",
        (
            f"Ola {first_name},\n\n"
            "Sua conta foi criada com sucesso na NOMA Studio.\n"
            "Agora voce ja pode acompanhar pedidos, atualizar sua conta e finalizar compras com mais rapidez.\n\n"
            "Se nao reconhece esse cadastro, responda este email para falar com nosso atendimento.\n\n"
            "NOMA Studio"
        ),
        None,
        [user.email],
        fail_silently=True,
    )


def _send_order_confirmation_email(order_obj):
    if not order_obj.customer_email:
        return
    send_mail(
        f"Pedido {order_obj.order_code} recebido",
        (
            f"Ola {order_obj.customer_name or 'cliente'},\n\n"
            f"Recebemos o seu pedido {order_obj.order_code} no valor de R$ {order_obj.total:.2f}.\n"
            f"Forma de pagamento: {order_obj.payment_method.name if order_obj.payment_method else 'Nao informada'}.\n"
            f"Entrega em: {order_obj.shipping_city}/{order_obj.shipping_state}.\n\n"
            "Voce pode acompanhar o pedido na sua conta.\n\n"
            "NOMA Studio"
        ).replace(".", ",", 1),
        None,
        [order_obj.customer_email],
        fail_silently=True,
    )


def _get_frontend_base_url():
    return (
        os.getenv("FRONTEND_BASE_URL", "http://localhost:3000")
        or "http://localhost:3000"
    ).rstrip("/")


def _get_backend_base_url():
    return (
        os.getenv("BACKEND_BASE_URL", "http://127.0.0.1:8000")
        or "http://127.0.0.1:8000"
    ).rstrip("/")


def _get_mercadopago_access_token():
    return (os.getenv("MERCADO_PAGO_ACCESS_TOKEN", "") or "").strip()


def _create_mercadopago_checkout(order_obj):
    access_token = _get_mercadopago_access_token()
    if not access_token:
        logger.error(
            "mercadopago.checkout.not_configured",
            extra={"order_code": order_obj.order_code},
        )
        return (
            None,
            {"detail": "Mercado Pago nao configurado no servidor"},
            status.HTTP_400_BAD_REQUEST,
        )

    frontend_base = _get_frontend_base_url()
    backend_base = _get_backend_base_url()
    payload_data = {
        "external_reference": order_obj.order_code,
        "payer": {
            "name": order_obj.customer_name,
            "email": order_obj.customer_email,
            "phone": {"number": order_obj.customer_phone},
        },
        "notification_url": f"{backend_base}/api/payments/mercadopago/webhook",
        "back_urls": {
            "success": f"{frontend_base}/pagamento/retorno?order={order_obj.order_code}",
            "failure": f"{frontend_base}/pagamento/retorno?order={order_obj.order_code}",
            "pending": f"{frontend_base}/pagamento/retorno?order={order_obj.order_code}",
        },
        "auto_return": "approved",
        "statement_descriptor": "NOMA STUDIO",
        "items": [
            {
                "id": item.product_id,
                "title": f"{item.product_name} {f'- {item.selected_size}' if item.selected_size else ''}".strip(),
                "quantity": item.qty,
                "currency_id": "BRL",
                "unit_price": float(item.unit_price),
            }
            for item in order_obj.items.all()
        ],
    }

    logger.info(
        "mercadopago.checkout.requested",
        extra={
            "order_code": order_obj.order_code,
            "items_count": len(payload_data["items"]),
            "total": float(order_obj.total),
        },
    )
    try:
        response = requests.post(
            "https://api.mercadopago.com/checkout/preferences",
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json",
            },
            json=payload_data,
            timeout=20,
        )
    except requests.RequestException:
        logger.exception(
            "mercadopago.checkout.request_failed",
            extra={"order_code": order_obj.order_code},
        )
        return (
            None,
            {"detail": "Falha ao conectar com Mercado Pago"},
            status.HTTP_502_BAD_GATEWAY,
        )

    if response.status_code >= 400:
        try:
            payload = response.json() if response.content else {}
        except ValueError:
            payload = {}
        message = (
            payload.get("message")
            or payload.get("error")
            or "Falha ao criar checkout do Mercado Pago"
        )
        logger.warning(
            "mercadopago.checkout.rejected",
            extra={
                "order_code": order_obj.order_code,
                "status_code": response.status_code,
                "provider_message": message,
            },
        )
        return None, {"detail": message}, status.HTTP_400_BAD_REQUEST

    payload = response.json()
    logger.info(
        "mercadopago.checkout.created",
        extra={
            "order_code": order_obj.order_code,
            "payment_reference": str(payload.get("id") or ""),
        },
    )
    return (
        {
            "provider": "mercadopago",
            "reference": str(payload.get("id") or ""),
            "checkout_url": payload.get("init_point") or "",
        },
        None,
        None,
    )


def _sync_mercadopago_payment(payment_id):
    access_token = _get_mercadopago_access_token()
    if not access_token or not payment_id:
        return None

    try:
        response = requests.get(
            f"https://api.mercadopago.com/v1/payments/{payment_id}",
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=20,
        )
    except requests.RequestException:
        logger.exception(
            "mercadopago.payment.sync_failed",
            extra={"payment_id": str(payment_id)},
        )
        return None

    if response.status_code >= 400:
        logger.warning(
            "mercadopago.payment.sync_rejected",
            extra={"payment_id": str(payment_id), "status_code": response.status_code},
        )
        return None

    payload = response.json()
    order_code = payload.get("external_reference")
    if not order_code:
        return None

    status_map = {
        "approved": Order.PAYMENT_STATUS_PAID,
        "authorized": Order.PAYMENT_STATUS_AWAITING,
        "pending": Order.PAYMENT_STATUS_AWAITING,
        "in_process": Order.PAYMENT_STATUS_AWAITING,
        "rejected": Order.PAYMENT_STATUS_FAILED,
        "cancelled": Order.PAYMENT_STATUS_FAILED,
        "cancelled_by_user": Order.PAYMENT_STATUS_FAILED,
        "refunded": Order.PAYMENT_STATUS_FAILED,
        "charged_back": Order.PAYMENT_STATUS_FAILED,
    }
    payment_status = status_map.get(
        payload.get("status"), Order.PAYMENT_STATUS_AWAITING
    )

    order = Order.objects.filter(order_code=order_code).first()
    if not order:
        logger.warning(
            "mercadopago.payment.order_not_found",
            extra={"payment_id": str(payment_id), "order_code": str(order_code)},
        )
        return None

    order.payment_provider = "mercadopago"
    order.payment_reference = str(payload.get("id") or order.payment_reference)
    order.payment_status = payment_status
    if payment_status == Order.PAYMENT_STATUS_PAID:
        order.payment_checkout_url = order.payment_checkout_url or ""
    order.save(
        update_fields=[
            "payment_provider",
            "payment_reference",
            "payment_status",
            "updated_at",
        ]
    )
    logger.info(
        "mercadopago.payment.synced",
        extra={
            "payment_id": str(payment_id),
            "order_code": order.order_code,
            "payment_status": order.payment_status,
        },
    )
    return order


@api_view(["GET"])
@permission_classes([AllowAny])
@extend_schema(
    responses={200: PaymentMethodSerializer(many=True)},
    description="Lista os metodos de pagamento configurados no admin.",
)
def list_payment_methods(request):
    methods = PaymentMethod.objects.filter(is_active=True).order_by(
        "sort_order", "name"
    )
    return Response(PaymentMethodSerializer(methods, many=True).data)


@api_view(["POST"])
@extend_schema(
    request=OrderRequestSerializer,
    responses={201: OrderResponseSerializer, 400: ErrorResponseSerializer},
    description="Cria um pedido com metodo de pagamento e persiste no banco.",
    examples=[
        OpenApiExample(
            "Pedido exemplo",
            value={
                "items": [
                    {"id": "p-01", "qty": 1},
                    {"id": "p-04", "qty": 2},
                ],
                "payment_method": "pix",
            },
            request_only=True,
        )
    ],
)
def create_order(request):
    serializer = OrderRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    items = serializer.validated_data["items"]
    customer_name = serializer.validated_data["customer_name"].strip()
    customer_email = serializer.validated_data["customer_email"].strip().lower()
    customer_phone = serializer.validated_data["customer_phone"].strip()
    customer_whatsapp = (
        serializer.validated_data.get("customer_whatsapp") or ""
    ).strip()
    shipping_postal_code = serializer.validated_data["shipping_postal_code"].strip()
    shipping_state = serializer.validated_data["shipping_state"].strip()
    shipping_city = serializer.validated_data["shipping_city"].strip()
    shipping_address_line1 = serializer.validated_data["shipping_address_line1"].strip()
    shipping_address_line2 = (
        serializer.validated_data.get("shipping_address_line2") or ""
    ).strip()
    shipping_reference = (
        serializer.validated_data.get("shipping_reference") or ""
    ).strip()
    customer_notes = (serializer.validated_data.get("customer_notes") or "").strip()
    payment_method_code = (
        serializer.validated_data.get("payment_method") or ""
    ).strip()

    if not items:
        logger.warning("order.create.rejected_empty_items")
        return Response(
            {"detail": "Pedido sem itens"}, status=status.HTTP_400_BAD_REQUEST
        )

    active_methods = list(
        PaymentMethod.objects.filter(is_active=True).order_by("sort_order", "name")
    )
    payment_method = None

    if active_methods:
        if not payment_method_code:
            logger.warning("order.create.rejected_missing_payment_method")
            return Response(
                {"detail": "Selecione um metodo de pagamento"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        payment_method = next(
            (method for method in active_methods if method.code == payment_method_code),
            None,
        )
        if not payment_method:
            logger.warning(
                "order.create.rejected_invalid_payment_method",
                extra={"payment_method_code": payment_method_code},
            )
            return Response(
                {"detail": "Metodo de pagamento invalido"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if (
            payment_method.code == "mercado_pago"
            and not _get_mercadopago_access_token()
        ):
            logger.error("order.create.rejected_mercadopago_not_configured")
            return Response(
                {"detail": "Mercado Pago nao configurado no servidor"},
                status=status.HTTP_400_BAD_REQUEST,
            )

    order_items = []
    subtotal = 0
    requested_product_codes = [item["id"] for item in items]

    with transaction.atomic():
        products = {
            product.product_code: product
            for product in Product.objects.filter(
                product_code__in=requested_product_codes, is_active=True
            )
        }
        variants = {
            (variant.product.product_code, variant.size): variant
            for variant in ProductVariant.objects.select_for_update()
            .select_related("product")
            .filter(
                product__product_code__in=requested_product_codes,
                product__is_active=True,
                is_active=True,
            )
        }

        for item in items:
            product_id = item["id"]
            selected_size = item["size"].strip()
            qty = int(item.get("qty", 0))
            product = products.get(product_id)
            variant = variants.get((product_id, selected_size))
            if not product or qty <= 0 or not variant:
                logger.warning(
                    "order.create.rejected_invalid_item",
                    extra={
                        "product_id": product_id,
                        "selected_size": selected_size,
                        "qty": qty,
                    },
                )
                return Response(
                    {"detail": "Item invalido no pedido"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if variant.stock_quantity < qty:
                logger.warning(
                    "order.create.rejected_stock_shortage",
                    extra={
                        "product_id": product_id,
                        "selected_size": selected_size,
                        "requested_qty": qty,
                        "available_qty": variant.stock_quantity,
                    },
                )
                return Response(
                    {
                        "detail": f"Estoque insuficiente para {product.name} no tamanho {selected_size}"
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            price = product.price
            subtotal += price * qty
            order_items.append(
                {
                    "id": product.product_code,
                    "name": product.name,
                    "size": selected_size,
                    "qty": qty,
                    "unit_price": price,
                    "variant": variant,
                }
            )

        shipping = 0 if subtotal >= 600 else 28
        discount = 0
        total = max(0, subtotal + shipping - discount)
        payment_status = (
            Order.PAYMENT_STATUS_AWAITING
            if payment_method
            else Order.PAYMENT_STATUS_PENDING
        )

        order_obj = Order.objects.create(
            user=request.user if request.user.is_authenticated else None,
            order_code=f"ord-{uuid4().hex[:8]}",
            customer_name=customer_name,
            customer_email=customer_email,
            customer_phone=customer_phone,
            customer_whatsapp=customer_whatsapp,
            shipping_postal_code=shipping_postal_code,
            shipping_state=shipping_state,
            shipping_city=shipping_city,
            shipping_address_line1=shipping_address_line1,
            shipping_address_line2=shipping_address_line2,
            shipping_reference=shipping_reference,
            customer_notes=customer_notes,
            payment_method=payment_method,
            payment_status=payment_status,
            payment_provider=(
                "mercadopago"
                if payment_method and payment_method.code == "mercado_pago"
                else ""
            ),
            order_status=Order.STATUS_OPEN,
            subtotal=subtotal,
            shipping=shipping,
            discount=discount,
            total=total,
        )

        for item in order_items:
            OrderItem.objects.create(
                order=order_obj,
                product_id=item["id"],
                product_name=item["name"],
                selected_size=item["size"],
                qty=item["qty"],
                unit_price=item["unit_price"],
            )
            variant = item["variant"]
            variant.stock_quantity -= item["qty"]
            variant.save(update_fields=["stock_quantity", "updated_at"])

        if payment_method and payment_method.code == "mercado_pago":
            checkout_payload, checkout_error, checkout_status = (
                _create_mercadopago_checkout(order_obj)
            )
            if checkout_error:
                logger.warning(
                    "order.create.rejected_checkout_failure",
                    extra={"order_code": order_obj.order_code},
                )
                transaction.set_rollback(True)
                return Response(checkout_error, status=checkout_status)
            order_obj.payment_provider = checkout_payload["provider"]
            order_obj.payment_reference = checkout_payload["reference"]
            order_obj.payment_checkout_url = checkout_payload["checkout_url"]
            order_obj.save(
                update_fields=[
                    "payment_provider",
                    "payment_reference",
                    "payment_checkout_url",
                    "updated_at",
                ]
            )

    _send_order_confirmation_email(order_obj)
    logger.info(
        "order.create.success",
        extra={
            "order_code": order_obj.order_code,
            "items_count": len(order_items),
            "payment_method": payment_method.code if payment_method else "",
            "total": float(order_obj.total),
        },
    )

    return Response(_serialize_order(order_obj), status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
@extend_schema(
    responses={200: OrderResponseSerializer(many=True)},
    description="Lista os pedidos do usuario autenticado.",
)
def list_my_orders(request):
    orders = (
        Order.objects.filter(user=request.user)
        .select_related("payment_method")
        .prefetch_related("items")
        .order_by("-created_at")
    )
    return Response([_serialize_order(order) for order in orders])


@api_view(["GET"])
@permission_classes([IsAuthenticated])
@extend_schema(
    responses={200: OrderResponseSerializer, 404: ErrorResponseSerializer},
    description="Retorna o detalhe de um pedido do usuario autenticado.",
)
def get_my_order_detail(request, order_code: str):
    order = (
        Order.objects.filter(user=request.user, order_code=order_code)
        .select_related("payment_method")
        .prefetch_related("items")
        .first()
    )
    if not order:
        return Response(
            {"detail": "Pedido nao encontrado"}, status=status.HTTP_404_NOT_FOUND
        )
    return Response(_serialize_order(order))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@extend_schema(
    responses={
        200: OrderResponseSerializer,
        400: ErrorResponseSerializer,
        404: ErrorResponseSerializer,
    },
    description="Cancela um pedido do usuario autenticado enquanto ele nao estiver pago.",
)
def cancel_my_order(request, order_code: str):
    with transaction.atomic():
        order = (
            Order.objects.select_for_update()
            .filter(user=request.user, order_code=order_code)
            .select_related("payment_method")
            .prefetch_related("items")
            .first()
        )
        if not order:
            logger.warning(
                "order.cancel.not_found",
                extra={"order_code": order_code},
            )
            return Response(
                {"detail": "Pedido nao encontrado"}, status=status.HTTP_404_NOT_FOUND
            )
        if order.order_status == Order.STATUS_CANCELED:
            logger.warning(
                "order.cancel.already_canceled",
                extra={"order_code": order.order_code},
            )
            return Response(
                {"detail": "Pedido ja cancelado"}, status=status.HTTP_400_BAD_REQUEST
            )
        if order.payment_status == Order.PAYMENT_STATUS_PAID:
            logger.warning(
                "order.cancel.rejected_paid_order",
                extra={"order_code": order.order_code},
            )
            return Response(
                {"detail": "Pedidos pagos nao podem ser cancelados automaticamente"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        for item in order.items.all():
            variant = (
                ProductVariant.objects.select_for_update()
                .filter(
                    product__product_code=item.product_id,
                    size=item.selected_size,
                )
                .first()
            )
            if variant:
                variant.stock_quantity += item.qty
                variant.save(update_fields=["stock_quantity", "updated_at"])

        order.order_status = Order.STATUS_CANCELED
        order.payment_status = Order.PAYMENT_STATUS_FAILED
        order.canceled_at = timezone.now()
        order.save(
            update_fields=[
                "order_status",
                "payment_status",
                "canceled_at",
                "updated_at",
            ]
        )
    logger.info(
        "order.cancel.success",
        extra={"order_code": order.order_code},
    )
    return Response(_serialize_order(order))


@csrf_exempt
def mercadopago_webhook(request):
    if request.method not in {"POST", "GET"}:
        logger.warning(
            "mercadopago.webhook.invalid_method",
            extra={"method": request.method},
        )
        return JsonResponse(
            {"detail": "Metodo nao permitido"},
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    payment_id = (
        request.GET.get("data.id")
        or request.GET.get("id")
        or request.GET.get("resource")
    )
    if not payment_id:
        try:
            payload = json.loads(request.body or b"{}")
        except json.JSONDecodeError:
            logger.warning("mercadopago.webhook.invalid_json")
            payload = {}
        payment_id = payload.get("data", {}).get("id") or payload.get("id")

    if not payment_id:
        logger.info("mercadopago.webhook.ignored_missing_payment_id")
        return JsonResponse({"ok": True})

    logger.info("mercadopago.webhook.received", extra={"payment_id": str(payment_id)})
    _sync_mercadopago_payment(str(payment_id))
    return JsonResponse({"ok": True})


def _serialize_user_profile(user):
    return serialize_auth_user(user)


@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
@extend_schema(
    request=UpdateUserProfileSerializer,
    responses={200: UserProfileSerializer, 204: None, 400: ErrorResponseSerializer},
    description="Consulta, atualiza ou remove a conta autenticada.",
)
def manage_my_account(request):
    if request.method == "GET":
        return Response(_serialize_user_profile(request.user))

    if request.method == "DELETE":
        request.user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = UpdateUserProfileSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    validated = serializer.validated_data
    user_model = get_user_model()
    user = request.user

    username = validated.get("username")
    if username is not None:
        username = username.strip()
        if (
            user_model.objects.filter(username__iexact=username)
            .exclude(pk=user.pk)
            .exists()
        ):
            return Response(
                {"detail": "Usuario ja existe"}, status=status.HTTP_400_BAD_REQUEST
            )
        user.username = username

    email = validated.get("email")
    if email is not None:
        email = email.strip().lower()
        if user_model.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
            return Response(
                {"detail": "Email ja cadastrado"}, status=status.HTTP_400_BAD_REQUEST
            )
        user.email = email

    if "first_name" in validated:
        user.first_name = (validated.get("first_name") or "").strip()
    if "last_name" in validated:
        user.last_name = (validated.get("last_name") or "").strip()

    user.save()
    return Response(_serialize_user_profile(user))


def _create_user_and_tokens(validated_data):
    user_model = get_user_model()
    username = validated_data["username"].strip()
    email = validated_data["email"].strip().lower()
    password = validated_data["password"]
    first_name = (validated_data.get("first_name") or "").strip()

    if user_model.objects.filter(username__iexact=username).exists():
        logger.warning("auth.register.username_already_exists")
        return (
            None,
            {"detail": "Usuario ja existe"},
            None,
            status.HTTP_400_BAD_REQUEST,
        )

    if user_model.objects.filter(email__iexact=email).exists():
        logger.warning("auth.register.email_already_exists")
        return (
            None,
            {"detail": "Email ja cadastrado"},
            None,
            status.HTTP_400_BAD_REQUEST,
        )

    user = user_model.objects.create_user(
        username=username,
        email=email,
        password=password,
        first_name=first_name,
    )
    _send_welcome_email(user)
    logger.info(
        "auth.register.success",
        extra={"user_id": user.id},
    )
    refresh = RefreshToken.for_user(user)
    user_payload = serialize_auth_user(user)
    access = str(refresh.access_token)
    return (
        user,
        {
            "username": user.username,
            "user": user_payload,
            "access": access,
        },
        str(refresh),
        status.HTTP_201_CREATED,
    )


@csrf_exempt
async def register_user(request):
    if request.method != "POST":
        logger.warning(
            "auth.register.invalid_method",
            extra={"method": request.method},
        )
        return JsonResponse(
            {"detail": "Metodo nao permitido"},
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    try:
        payload = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        logger.warning("auth.register.invalid_json")
        return JsonResponse(
            {"detail": "JSON invalido"}, status=status.HTTP_400_BAD_REQUEST
        )

    serializer = RegisterUserSerializer(data=payload)
    if not serializer.is_valid():
        logger.warning("auth.register.validation_failed")
        return JsonResponse(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    user, response_payload, refresh_token, response_status = await sync_to_async(
        _create_user_and_tokens
    )(serializer.validated_data)
    if not user:
        return JsonResponse(response_payload, status=response_status)

    response_serializer = RegisterUserResponseSerializer(response_payload)
    response = JsonResponse(response_serializer.data, status=response_status)
    set_refresh_cookie(response, refresh_token)
    return response
