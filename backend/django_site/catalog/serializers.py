from rest_framework import serializers


class ProductVariantSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    size = serializers.CharField()
    stock_quantity = serializers.IntegerField()
    in_stock = serializers.SerializerMethodField()

    def get_in_stock(self, obj):
        return bool(getattr(obj, "in_stock", False))


class ProductSerializer(serializers.Serializer):
    id = serializers.CharField(source="product_code")
    name = serializers.CharField()
    price = serializers.IntegerField()
    category = serializers.CharField()
    colors = serializers.ListField(child=serializers.CharField())
    tag = serializers.CharField()
    image = serializers.URLField()
    sizes = serializers.SerializerMethodField()
    variants = serializers.SerializerMethodField()
    available_stock = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()
    description = serializers.CharField()

    def _get_variants(self, obj):
        prefetched = getattr(obj, "prefetched_variants", None)
        if prefetched is not None:
            return prefetched
        return obj.variants.filter(is_active=True).order_by("sort_order", "size")

    def get_sizes(self, obj):
        variants = self._get_variants(obj)
        return [variant.size for variant in variants]

    def get_variants(self, obj):
        variants = self._get_variants(obj)
        return ProductVariantSerializer(variants, many=True).data

    def get_available_stock(self, obj):
        return sum(
            max(variant.stock_quantity, 0) for variant in self._get_variants(obj)
        )

    def get_in_stock(self, obj):
        return bool(getattr(obj, "in_stock", False))


class ProductListSerializer(serializers.Serializer):
    items = ProductSerializer(many=True)


class AdminProductVariantSerializer(serializers.Serializer):
    id = serializers.IntegerField(required=False)
    size = serializers.CharField(max_length=20)
    stock_quantity = serializers.IntegerField(min_value=0)
    is_active = serializers.BooleanField(required=False, default=True)
    sort_order = serializers.IntegerField(required=False, min_value=0, default=0)


class AdminProductSerializer(serializers.Serializer):
    id = serializers.IntegerField(required=False)
    product_code = serializers.CharField(max_length=40)
    name = serializers.CharField(max_length=200)
    price = serializers.IntegerField(min_value=0)
    category = serializers.CharField(max_length=80)
    colors = serializers.ListField(
        child=serializers.CharField(max_length=80), required=False
    )
    tag = serializers.CharField(max_length=80, required=False, allow_blank=True)
    image = serializers.URLField()
    description = serializers.CharField()
    is_active = serializers.BooleanField(required=False, default=True)
    sort_order = serializers.IntegerField(required=False, min_value=0, default=0)
    variants = AdminProductVariantSerializer(many=True, required=False)
    sizes = serializers.ListField(
        child=serializers.CharField(max_length=20), required=False
    )
    available_stock = serializers.IntegerField(required=False)
    in_stock = serializers.BooleanField(required=False)

    def validate(self, attrs):
        variants = attrs.get("variants")
        if variants is not None:
            if len(variants) == 0:
                raise serializers.ValidationError(
                    {"variants": "Informe ao menos uma variante para o produto."}
                )
            seen_sizes = set()
            normalized_variants = []
            for index, variant in enumerate(variants, start=1):
                size = (variant.get("size") or "").strip()
                if not size:
                    raise serializers.ValidationError(
                        {"variants": "Cada variante precisa informar um tamanho."}
                    )
                size_key = size.lower()
                if size_key in seen_sizes:
                    raise serializers.ValidationError(
                        {"variants": f"Tamanho duplicado: {size}."}
                    )
                seen_sizes.add(size_key)
                normalized_variants.append(
                    {
                        "id": variant.get("id"),
                        "size": size,
                        "stock_quantity": int(variant.get("stock_quantity", 0)),
                        "is_active": bool(variant.get("is_active", True)),
                        "sort_order": int(variant.get("sort_order", index * 10)),
                    }
                )

            attrs["variants"] = normalized_variants
            attrs["sizes"] = [
                variant["size"]
                for variant in normalized_variants
                if variant["is_active"]
            ]
            if attrs.get("is_active", True) and not attrs["sizes"]:
                raise serializers.ValidationError(
                    {
                        "variants": "Produto ativo precisa ter ao menos uma variante ativa."
                    }
                )

        if "colors" in attrs:
            attrs["colors"] = [
                color.strip() for color in attrs.get("colors", []) if color.strip()
            ]
        if "tag" in attrs:
            attrs["tag"] = (attrs.get("tag") or "").strip()
        if "name" in attrs:
            attrs["name"] = attrs["name"].strip()
        if "category" in attrs:
            attrs["category"] = attrs["category"].strip()
        if "description" in attrs:
            attrs["description"] = attrs["description"].strip()
        if "product_code" in attrs:
            attrs["product_code"] = attrs["product_code"].strip()
        return attrs


class AdminVariantStockSerializer(serializers.Serializer):
    stock_quantity = serializers.IntegerField(min_value=0)
    is_active = serializers.BooleanField(required=False)


class AdminImageUploadResponseSerializer(serializers.Serializer):
    url = serializers.URLField()


class OrderItemRequestSerializer(serializers.Serializer):
    id = serializers.CharField(help_text="ID do produto")
    size = serializers.CharField(help_text="Tamanho selecionado")
    qty = serializers.IntegerField(min_value=1, help_text="Quantidade")


class OrderRequestSerializer(serializers.Serializer):
    items = OrderItemRequestSerializer(many=True)
    payment_method = serializers.CharField(required=False, allow_blank=True)
    customer_name = serializers.CharField(max_length=180)
    customer_email = serializers.EmailField()
    customer_phone = serializers.CharField(max_length=32)
    customer_whatsapp = serializers.CharField(
        required=False, allow_blank=True, max_length=32
    )
    shipping_postal_code = serializers.CharField(max_length=20)
    shipping_state = serializers.CharField(max_length=80)
    shipping_city = serializers.CharField(max_length=120)
    shipping_address_line1 = serializers.CharField(max_length=255)
    shipping_address_line2 = serializers.CharField(
        required=False, allow_blank=True, max_length=255
    )
    shipping_reference = serializers.CharField(
        required=False, allow_blank=True, max_length=255
    )
    customer_notes = serializers.CharField(required=False, allow_blank=True)


class PaymentMethodSerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    payment_type = serializers.CharField()
    instructions = serializers.CharField(allow_blank=True)
    account_target = serializers.CharField(allow_blank=True)


class OrderItemResponseSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    size = serializers.CharField(allow_blank=True, required=False)
    qty = serializers.IntegerField()
    unit_price = serializers.IntegerField()


class OrderResponseSerializer(serializers.Serializer):
    id = serializers.CharField()
    created_at = serializers.DateTimeField()
    updated_at = serializers.DateTimeField(required=False)
    order_status = serializers.CharField(required=False)
    canceled_at = serializers.DateTimeField(required=False, allow_null=True)
    payment_provider = serializers.CharField(required=False, allow_blank=True)
    payment_reference = serializers.CharField(required=False, allow_blank=True)
    payment_checkout_url = serializers.URLField(required=False, allow_blank=True)
    customer_name = serializers.CharField(required=False)
    customer_email = serializers.EmailField(required=False)
    customer_phone = serializers.CharField(required=False)
    customer_whatsapp = serializers.CharField(required=False, allow_blank=True)
    shipping_postal_code = serializers.CharField(required=False)
    shipping_state = serializers.CharField(required=False)
    shipping_city = serializers.CharField(required=False)
    shipping_address_line1 = serializers.CharField(required=False)
    shipping_address_line2 = serializers.CharField(required=False, allow_blank=True)
    shipping_reference = serializers.CharField(required=False, allow_blank=True)
    customer_notes = serializers.CharField(required=False, allow_blank=True)
    items = OrderItemResponseSerializer(many=True)
    payment_method = serializers.CharField(allow_blank=True, required=False)
    payment_method_label = serializers.CharField(allow_blank=True, required=False)
    payment_status = serializers.CharField(required=False)
    payment_instructions = serializers.CharField(allow_blank=True, required=False)
    payment_target = serializers.CharField(allow_blank=True, required=False)
    subtotal = serializers.IntegerField()
    shipping = serializers.IntegerField()
    discount = serializers.IntegerField()
    total = serializers.IntegerField()


class RegisterUserSerializer(serializers.Serializer):
    username = serializers.CharField(min_length=3, max_length=150)
    email = serializers.EmailField()
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    password = serializers.CharField(min_length=8, max_length=128, write_only=True)


class UserProfileSerializer(serializers.Serializer):
    id = serializers.IntegerField(required=False)
    username = serializers.CharField()
    email = serializers.EmailField()
    first_name = serializers.CharField(allow_blank=True)
    last_name = serializers.CharField(allow_blank=True)
    is_staff = serializers.BooleanField(required=False)
    roles = serializers.ListField(child=serializers.CharField(), required=False)


class UpdateUserProfileSerializer(serializers.Serializer):
    username = serializers.CharField(required=False, min_length=3, max_length=150)
    email = serializers.EmailField(required=False)
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=150)


class RegisterUserResponseSerializer(serializers.Serializer):
    username = serializers.CharField()
    access = serializers.CharField()
    user = UserProfileSerializer(required=False)


class ErrorResponseSerializer(serializers.Serializer):
    detail = serializers.CharField()
