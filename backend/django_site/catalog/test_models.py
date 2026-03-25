from django.test import TestCase

from .models import Product, ProductVariant


class ProductModelTests(TestCase):
    def setUp(self):
        self.product = Product.objects.create(
            product_code="model-001",
            name="Produto Model Test",
            price=100,
            category="Teste",
            colors=["Preto"],
            tag="Base",
            image="https://example.com/model.jpg",
            sizes=["P", "M", "G"],
            description="Produto para teste de modelo.",
            is_active=True,
        )

    def test_available_stock_counts_only_active_variants(self):
        ProductVariant.objects.create(
            product=self.product,
            size="P",
            stock_quantity=5,
            is_active=True,
            sort_order=10,
        )
        ProductVariant.objects.create(
            product=self.product,
            size="M",
            stock_quantity=2,
            is_active=False,
            sort_order=20,
        )

        self.assertEqual(self.product.available_stock, 5)
        self.assertTrue(self.product.in_stock)

    def test_variant_in_stock_depends_on_product_and_variant_state(self):
        variant = ProductVariant.objects.create(
            product=self.product,
            size="G",
            stock_quantity=3,
            is_active=True,
            sort_order=30,
        )
        self.assertTrue(variant.in_stock)

        self.product.is_active = False
        self.product.save(update_fields=["is_active"])
        variant.refresh_from_db()
        self.assertFalse(variant.in_stock)
