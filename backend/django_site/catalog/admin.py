from django.contrib import admin

from .models import Order, OrderItem, PaymentMethod, Product, ProductVariant


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 0
    fields = ("size", "stock_quantity", "is_active", "sort_order")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "product_code",
        "name",
        "category",
        "price",
        "available_stock_display",
        "is_active",
        "sort_order",
    )
    list_filter = ("category", "is_active")
    search_fields = ("product_code", "name", "category")
    ordering = ("sort_order", "name")
    inlines = [ProductVariantInline]

    @admin.display(description="Estoque")
    def available_stock_display(self, obj):
        return obj.available_stock


@admin.register(PaymentMethod)
class PaymentMethodAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "payment_type", "is_active", "sort_order")
    list_filter = ("payment_type", "is_active")
    search_fields = ("name", "code", "account_target")
    ordering = ("sort_order", "name")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "order_code",
        "customer_name",
        "customer_email",
        "order_status",
        "payment_method",
        "payment_status",
        "total",
        "updated_at",
    )
    list_filter = ("order_status", "payment_status", "payment_method")
    search_fields = (
        "order_code",
        "user__username",
        "customer_name",
        "customer_email",
        "customer_phone",
        "customer_whatsapp",
    )
    inlines = [OrderItemInline]
    readonly_fields = ("created_at", "updated_at", "canceled_at")
    actions = [
        "mark_payment_awaiting",
        "mark_payment_paid",
        "mark_payment_failed",
        "mark_order_fulfilled",
    ]

    fieldsets = (
        (
            "Resumo",
            {
                "fields": (
                    "user",
                    "order_code",
                    "order_status",
                    "payment_method",
                    "payment_status",
                    "created_at",
                    "updated_at",
                    "canceled_at",
                ),
            },
        ),
        (
            "Cliente",
            {
                "fields": (
                    "customer_name",
                    "customer_email",
                    "customer_phone",
                    "customer_whatsapp",
                    "customer_notes",
                ),
            },
        ),
        (
            "Entrega",
            {
                "fields": (
                    "shipping_postal_code",
                    "shipping_state",
                    "shipping_city",
                    "shipping_address_line1",
                    "shipping_address_line2",
                    "shipping_reference",
                ),
            },
        ),
        (
            "Valores",
            {
                "fields": ("subtotal", "shipping", "discount", "total"),
            },
        ),
    )

    @admin.action(description="Marcar pagamento como aguardando confirmacao")
    def mark_payment_awaiting(self, request, queryset):
        queryset.update(payment_status=Order.PAYMENT_STATUS_AWAITING)

    @admin.action(description="Marcar pagamento como pago")
    def mark_payment_paid(self, request, queryset):
        queryset.update(payment_status=Order.PAYMENT_STATUS_PAID)

    @admin.action(description="Marcar pagamento como falhou")
    def mark_payment_failed(self, request, queryset):
        queryset.update(payment_status=Order.PAYMENT_STATUS_FAILED)

    @admin.action(description="Marcar pedido como concluido")
    def mark_order_fulfilled(self, request, queryset):
        queryset.update(order_status=Order.STATUS_FULFILLED)
