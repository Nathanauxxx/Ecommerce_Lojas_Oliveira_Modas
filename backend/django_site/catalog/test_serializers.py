from django.test import TestCase

from .serializers import AdminProductSerializer, OrderRequestSerializer


class AdminProductSerializerTests(TestCase):
    def test_rejects_duplicate_variant_sizes(self):
        serializer = AdminProductSerializer(
            data={
                "product_code": "dup-size-01",
                "name": "Produto com tamanho duplicado",
                "price": 199,
                "category": "Teste",
                "colors": ["Preto"],
                "image": "https://example.com/product.jpg",
                "description": "Descricao teste",
                "is_active": True,
                "variants": [
                    {
                        "size": "M",
                        "stock_quantity": 2,
                        "is_active": True,
                        "sort_order": 10,
                    },
                    {
                        "size": "m",
                        "stock_quantity": 3,
                        "is_active": True,
                        "sort_order": 20,
                    },
                ],
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("variants", serializer.errors)

    def test_rejects_active_product_without_active_variants(self):
        serializer = AdminProductSerializer(
            data={
                "product_code": "no-active-variant",
                "name": "Produto sem variante ativa",
                "price": 150,
                "category": "Teste",
                "colors": ["Areia"],
                "image": "https://example.com/product2.jpg",
                "description": "Descricao teste 2",
                "is_active": True,
                "variants": [
                    {
                        "size": "P",
                        "stock_quantity": 2,
                        "is_active": False,
                        "sort_order": 10,
                    },
                ],
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("variants", serializer.errors)


class OrderRequestSerializerTests(TestCase):
    def test_rejects_invalid_quantity(self):
        serializer = OrderRequestSerializer(
            data={
                "items": [{"id": "p-01", "size": "M", "qty": 0}],
                "payment_method": "pix",
                "customer_name": "Cliente",
                "customer_email": "cliente@example.com",
                "customer_phone": "11999990000",
                "shipping_postal_code": "01001-000",
                "shipping_state": "SP",
                "shipping_city": "Sao Paulo",
                "shipping_address_line1": "Rua Exemplo, 123",
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("items", serializer.errors)
