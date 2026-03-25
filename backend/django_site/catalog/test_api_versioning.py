from django.test import TestCase
from rest_framework.test import APIClient

from .models import Product, ProductVariant


class ApiVersioningTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.product = Product.objects.create(
            product_code="api-v-test-01",
            name="Produto API Versionada",
            price=349,
            category="Teste",
            colors=["Preto"],
            tag="Novo",
            image="https://example.com/produto-versionado.jpg",
            sizes=["M"],
            description="Produto para testar versoes da API.",
            is_active=True,
        )
        ProductVariant.objects.create(
            product=self.product,
            size="M",
            stock_quantity=7,
            is_active=True,
            sort_order=10,
        )

    def test_legacy_alias_and_v1_return_same_contract(self):
        legacy_response = self.client.get("/api/products")
        v1_response = self.client.get("/api/v1/products")

        self.assertEqual(legacy_response.status_code, 200)
        self.assertEqual(v1_response.status_code, 200)
        self.assertIn("items", legacy_response.json())
        self.assertIn("items", v1_response.json())

    def test_v2_products_return_new_contract_with_meta(self):
        response = self.client.get("/api/v2/products")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertIn("data", payload)
        self.assertIn("meta", payload)
        self.assertEqual(payload["meta"]["api_version"], "v2")
        self.assertGreaterEqual(len(payload["data"]), 1)
        first = payload["data"][0]
        self.assertIn("pricing", first)
        self.assertIn("inventory", first)
        self.assertEqual(first["pricing"]["currency"], "BRL")

    def test_v2_product_detail_returns_404_for_unknown_product(self):
        response = self.client.get("/api/v2/products/not-found")

        self.assertEqual(response.status_code, 404)
