from django.urls import path

from catalog import auth_views
from catalog import views as v1_views

from . import views

urlpatterns = [
    path(
        "auth/token/",
        auth_views.EcommerceTokenObtainPairView.as_view(),
        name="auth-token",
    ),
    path(
        "auth/token/refresh/",
        auth_views.EcommerceTokenRefreshView.as_view(),
        name="auth-token-refresh",
    ),
    path("auth/logout/", auth_views.LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", auth_views.AuthMeView.as_view(), name="auth-me"),
    path("auth/register/", v1_views.register_user, name="auth-register"),
    path("products", views.list_products_v2, name="products-list"),
    path("products/<str:product_id>", views.get_product_v2, name="products-detail"),
    # v2 rollout starts with catalog changes; order/auth endpoints stay compatible.
    path("orders", v1_views.create_order, name="orders-create"),
    path("orders/me", v1_views.list_my_orders, name="orders-mine"),
    path(
        "orders/me/<str:order_code>",
        v1_views.get_my_order_detail,
        name="orders-mine-detail",
    ),
    path(
        "orders/me/<str:order_code>/cancel",
        v1_views.cancel_my_order,
        name="orders-mine-cancel",
    ),
    path("payment-methods", v1_views.list_payment_methods, name="payment-methods-list"),
    path("account/me", v1_views.manage_my_account, name="account-manage"),
]
