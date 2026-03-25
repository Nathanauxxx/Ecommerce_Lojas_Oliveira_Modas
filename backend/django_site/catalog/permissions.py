from rest_framework.permissions import BasePermission

from .auth_utils import ROLE_MANAGER, ROLE_OPERATOR, user_has_any_role


class IsManagerOrAdmin(BasePermission):
    message = "Permissao de gestor/admin obrigatoria."

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and user_has_any_role(request.user, [ROLE_MANAGER])
        )


class IsCatalogOperatorOrAbove(BasePermission):
    message = "Permissao de operador/gestor/admin obrigatoria."

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and user_has_any_role(request.user, [ROLE_OPERATOR, ROLE_MANAGER])
        )
