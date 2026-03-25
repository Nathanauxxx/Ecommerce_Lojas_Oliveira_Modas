from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from catalog.models import Product
from catalog.serializers import ErrorResponseSerializer

from .serializers import ProductListV2Serializer, ProductV2Serializer


@api_view(["GET"])
@permission_classes([AllowAny])
@extend_schema(
    responses={200: ProductListV2Serializer},
    description=(
        "Lista produtos ativos no contrato v2. "
        "A resposta usa envelope com data/meta e estrutura de preco/estoque."
    ),
)
def list_products_v2(request):
    del request
    products = (
        Product.objects.filter(is_active=True)
        .prefetch_related("variants")
        .order_by("sort_order", "name")
    )
    for product in products:
        product.prefetched_variants = [
            variant for variant in product.variants.all() if variant.is_active
        ]

    serialized = ProductV2Serializer(products, many=True).data
    return Response(
        {
            "data": serialized,
            "meta": {
                "api_version": "v2",
                "total_items": len(serialized),
            },
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
@extend_schema(
    responses={200: ProductV2Serializer, 404: ErrorResponseSerializer},
    description="Retorna detalhe do produto no contrato v2.",
)
def get_product_v2(request, product_id: str):
    del request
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
    return Response(ProductV2Serializer(product).data)
