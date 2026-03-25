from rest_framework import serializers


class ProductVariantV2Serializer(serializers.Serializer):
    id = serializers.IntegerField()
    size = serializers.CharField()
    stock_quantity = serializers.IntegerField()
    is_active = serializers.BooleanField()


class ProductV2Serializer(serializers.Serializer):
    id = serializers.CharField(source="product_code")
    sku = serializers.CharField(source="product_code")
    name = serializers.CharField()
    description = serializers.CharField()
    category = serializers.CharField()
    tags = serializers.SerializerMethodField()
    colors = serializers.ListField(child=serializers.CharField())
    media = serializers.SerializerMethodField()
    pricing = serializers.SerializerMethodField()
    inventory = serializers.SerializerMethodField()

    def get_tags(self, obj):
        if obj.tag:
            return [obj.tag]
        return []

    def get_media(self, obj):
        return {"primary_image_url": obj.image}

    def get_pricing(self, obj):
        return {
            "amount": obj.price,
            "currency": "BRL",
            "display": f"R$ {obj.price:.2f}".replace(".", ","),
        }

    def get_inventory(self, obj):
        variants = getattr(obj, "prefetched_variants", None)
        if variants is None:
            variants = obj.variants.filter(is_active=True).order_by(
                "sort_order", "size"
            )

        available_stock = sum(max(variant.stock_quantity, 0) for variant in variants)
        serialized_variants = ProductVariantV2Serializer(variants, many=True).data
        return {
            "available_stock": available_stock,
            "in_stock": available_stock > 0,
            "variants": serialized_variants,
        }


class ProductListV2Serializer(serializers.Serializer):
    data = ProductV2Serializer(many=True)
    meta = serializers.DictField()
