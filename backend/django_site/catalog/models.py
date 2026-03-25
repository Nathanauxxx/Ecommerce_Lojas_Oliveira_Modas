from django.db import models


class Product(models.Model):
    product_code = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=200)
    price = models.PositiveIntegerField(default=0)
    category = models.CharField(max_length=80)
    colors = models.JSONField(default=list, blank=True)
    tag = models.CharField(max_length=80, blank=True, default="")
    image = models.URLField()
    sizes = models.JSONField(default=list, blank=True)
    description = models.TextField()
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self):
        return f"{self.product_code} - {self.name}"

    @property
    def available_stock(self):
        variants = getattr(self, "prefetched_variants", None)
        if variants is None:
            variants = self.variants.filter(is_active=True)
        return sum(max(variant.stock_quantity, 0) for variant in variants)

    @property
    def in_stock(self):
        return self.is_active and self.available_stock > 0


class ProductVariant(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="variants"
    )
    size = models.CharField(max_length=20)
    stock_quantity = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "size"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "size"], name="unique_product_variant_size"
            ),
        ]

    def __str__(self):
        return f"{self.product.product_code} / {self.size}"

    @property
    def in_stock(self):
        return self.product.is_active and self.is_active and self.stock_quantity > 0


class PaymentMethod(models.Model):
    PAYMENT_TYPE_PIX = "pix"
    PAYMENT_TYPE_TRANSFER = "transfer"
    PAYMENT_TYPE_MANUAL_CARD = "manual_card"
    PAYMENT_TYPE_CASH = "cash"
    PAYMENT_TYPE_GATEWAY = "gateway"
    PAYMENT_TYPE_CHOICES = [
        (PAYMENT_TYPE_PIX, "Pix"),
        (PAYMENT_TYPE_TRANSFER, "Transferencia"),
        (PAYMENT_TYPE_MANUAL_CARD, "Cartao manual"),
        (PAYMENT_TYPE_CASH, "Dinheiro"),
        (PAYMENT_TYPE_GATEWAY, "Gateway online"),
    ]

    code = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=120)
    payment_type = models.CharField(max_length=20, choices=PAYMENT_TYPE_CHOICES)
    instructions = models.TextField(blank=True, default="")
    account_target = models.CharField(max_length=160, blank=True, default="")
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name


class Order(models.Model):
    STATUS_OPEN = "open"
    STATUS_CANCELED = "canceled"
    STATUS_FULFILLED = "fulfilled"
    STATUS_CHOICES = [
        (STATUS_OPEN, "Aberto"),
        (STATUS_CANCELED, "Cancelado"),
        (STATUS_FULFILLED, "Concluido"),
    ]

    PAYMENT_STATUS_PENDING = "pending"
    PAYMENT_STATUS_AWAITING = "awaiting_confirmation"
    PAYMENT_STATUS_PAID = "paid"
    PAYMENT_STATUS_FAILED = "failed"
    PAYMENT_STATUS_CHOICES = [
        (PAYMENT_STATUS_PENDING, "Pendente"),
        (PAYMENT_STATUS_AWAITING, "Aguardando confirmacao"),
        (PAYMENT_STATUS_PAID, "Pago"),
        (PAYMENT_STATUS_FAILED, "Falhou"),
    ]

    user = models.ForeignKey(
        "auth.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )
    order_code = models.CharField(max_length=24, unique=True)
    customer_name = models.CharField(max_length=180, blank=True, default="")
    customer_email = models.EmailField(blank=True, default="")
    customer_phone = models.CharField(max_length=32, blank=True, default="")
    customer_whatsapp = models.CharField(max_length=32, blank=True, default="")
    shipping_postal_code = models.CharField(max_length=20, blank=True, default="")
    shipping_state = models.CharField(max_length=80, blank=True, default="")
    shipping_city = models.CharField(max_length=120, blank=True, default="")
    shipping_address_line1 = models.CharField(max_length=255, blank=True, default="")
    shipping_address_line2 = models.CharField(max_length=255, blank=True, default="")
    shipping_reference = models.CharField(max_length=255, blank=True, default="")
    customer_notes = models.TextField(blank=True, default="")
    payment_method = models.ForeignKey(
        PaymentMethod,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )
    payment_status = models.CharField(
        max_length=24,
        choices=PAYMENT_STATUS_CHOICES,
        default=PAYMENT_STATUS_PENDING,
    )
    payment_provider = models.CharField(max_length=40, blank=True, default="")
    payment_reference = models.CharField(max_length=120, blank=True, default="")
    payment_checkout_url = models.URLField(blank=True, default="")
    order_status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default=STATUS_OPEN,
    )
    subtotal = models.IntegerField(default=0)
    shipping = models.IntegerField(default=0)
    discount = models.IntegerField(default=0)
    total = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    canceled_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.order_code


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product_id = models.CharField(max_length=40)
    product_name = models.CharField(max_length=200)
    selected_size = models.CharField(max_length=20, blank=True, default="")
    qty = models.PositiveIntegerField(default=1)
    unit_price = models.IntegerField(default=0)

    def __str__(self):
        return f"{self.product_name} x{self.qty}"
