from django.urls import path

from . import auth_views, views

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
    path("products", views.list_products, name="products-list"),
    path("products/<str:product_id>", views.get_product, name="products-detail"),
    path("admin/products", views.manage_admin_products, name="admin-products"),
    path(
        "admin/products/<str:product_id>",
        views.manage_admin_product_detail,
        name="admin-products-detail",
    ),
    path(
        "admin/products/<str:product_id>/variants/<int:variant_id>/stock",
        views.update_admin_variant_stock,
        name="admin-products-variant-stock",
    ),
    path(
        "admin/uploads/image",
        views.upload_admin_product_image,
        name="admin-products-image-upload",
    ),
    path("payment-methods", views.list_payment_methods, name="payment-methods-list"),
    path("orders", views.create_order, name="orders-create"),
    path("orders/me", views.list_my_orders, name="orders-mine"),
    path(
        "orders/me/<str:order_code>",
        views.get_my_order_detail,
        name="orders-mine-detail",
    ),
    path(
        "orders/me/<str:order_code>/cancel",
        views.cancel_my_order,
        name="orders-mine-cancel",
    ),
    path(
        "payments/mercadopago/webhook",
        views.mercadopago_webhook,
        name="mercadopago-webhook",
    ),
    path("account/me", views.manage_my_account, name="account-manage"),
    path("auth/register/", views.register_user, name="auth-register"),
]
