from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Order, PaymentMethod, Product, ProductVariant


class CatalogApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.product = Product.objects.create(
            product_code="p-test-01",
            name="Produto Teste",
            price=199,
            category="Teste",
            colors=["Preto"],
            tag="Novo",
            image="https://example.com/produto.jpg",
            sizes=["M"],
            description="Produto criado no teste.",
            is_active=True,
        )
        ProductVariant.objects.create(
            product=self.product,
            size="M",
            stock_quantity=5,
            is_active=True,
            sort_order=10,
        )
        PaymentMethod.objects.create(
            code="pix",
            name="Pix",
            payment_type=PaymentMethod.PAYMENT_TYPE_PIX,
            instructions="Pague por Pix.",
            account_target="chave-pix",
            is_active=True,
            sort_order=10,
        )

    def test_list_products_uses_database(self):
        response = self.client.get("/api/products")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertGreaterEqual(len(payload["items"]), 1)
        self.assertTrue(
            Product.objects.filter(product_code=payload["items"][0]["id"]).exists()
        )

    def test_list_payment_methods_returns_active_methods(self):
        response = self.client.get("/api/payment-methods")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertGreaterEqual(len(payload), 1)
        self.assertTrue(
            PaymentMethod.objects.filter(
                code=payload[0]["code"], is_active=True
            ).exists()
        )


class RegistrationTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_register_user_returns_tokens(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "cliente1",
                "email": "cliente1@example.com",
                "first_name": "Cliente",
                "password": "senha12345",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        payload = response.json()
        self.assertIn("access", payload)
        self.assertIn("user", payload)
        self.assertIn("refresh_token", response.cookies)
        self.assertTrue(get_user_model().objects.filter(username="cliente1").exists())
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("Sua conta na NOMA Studio foi criada", mail.outbox[0].subject)


class AccountTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = get_user_model().objects.create_user(
            username="cliente-conta",
            email="conta@example.com",
            password="senha12345",
            first_name="Cliente",
        )
        self.client.force_authenticate(user=self.user)

    def test_get_my_account_returns_profile(self):
        response = self.client.get("/api/account/me")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["username"], self.user.username)
        self.assertEqual(payload["email"], self.user.email)
        self.assertFalse(payload["is_staff"])
        self.assertIn("roles", payload)

    def test_patch_my_account_updates_profile(self):
        response = self.client.patch(
            "/api/account/me",
            {
                "first_name": "Cliente Atualizado",
                "last_name": "Silva",
                "email": "novo-email@example.com",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, "Cliente Atualizado")
        self.assertEqual(self.user.last_name, "Silva")
        self.assertEqual(self.user.email, "novo-email@example.com")

    def test_delete_my_account_removes_user(self):
        response = self.client.delete("/api/account/me")

        self.assertEqual(response.status_code, 204)
        self.assertFalse(get_user_model().objects.filter(pk=self.user.pk).exists())


class OrderTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = get_user_model().objects.create_user(
            username="comprador",
            email="comprador@example.com",
            password="senha12345",
        )
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(
            product_code="p-order-01",
            name="Produto Pedido",
            price=250,
            category="Teste",
            colors=["Azul"],
            tag="Base",
            image="https://example.com/pedido.jpg",
            sizes=["M"],
            description="Produto para testes de pedido.",
            is_active=True,
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            size="M",
            stock_quantity=6,
            is_active=True,
            sort_order=10,
        )
        self.payment_method = PaymentMethod.objects.create(
            code="pix",
            name="Pix",
            payment_type=PaymentMethod.PAYMENT_TYPE_PIX,
            instructions="Pague por Pix.",
            account_target="chave-pix",
            is_active=True,
            sort_order=10,
        )

    def test_create_order_requires_payment_method_and_persists_it(self):
        starting_stock = self.variant.stock_quantity

        response = self.client.post(
            "/api/orders",
            {
                "items": [
                    {
                        "id": self.product.product_code,
                        "size": self.variant.size,
                        "qty": 2,
                    }
                ],
                "payment_method": self.payment_method.code,
                "customer_name": "Comprador Teste",
                "customer_email": "comprador@example.com",
                "customer_phone": "11999990000",
                "customer_whatsapp": "11999990000",
                "shipping_postal_code": "01001-000",
                "shipping_state": "SP",
                "shipping_city": "Sao Paulo",
                "shipping_address_line1": "Rua Exemplo, 123",
                "shipping_address_line2": "Apto 45",
                "shipping_reference": "Portaria azul",
                "customer_notes": "Entregar em horario comercial",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        payload = response.json()
        self.assertEqual(payload["payment_method"], self.payment_method.code)
        self.assertEqual(payload["payment_status"], Order.PAYMENT_STATUS_AWAITING)
        self.assertEqual(payload["customer_name"], "Comprador Teste")
        self.assertEqual(payload["shipping_city"], "Sao Paulo")
        self.assertTrue(
            Order.objects.filter(
                order_code=payload["id"], payment_method=self.payment_method
            ).exists()
        )
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, starting_stock - 2)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn(payload["id"], mail.outbox[0].subject)

    @patch("catalog.views.requests.post")
    @patch.dict(
        "os.environ",
        {
            "MERCADO_PAGO_ACCESS_TOKEN": "test-token",
            "FRONTEND_BASE_URL": "http://localhost:3000",
            "BACKEND_BASE_URL": "http://127.0.0.1:8000",
        },
        clear=False,
    )
    def test_create_order_with_mercadopago_returns_checkout_url(self, mock_post):
        PaymentMethod.objects.update_or_create(
            code="mercado_pago",
            defaults={
                "name": "Mercado Pago Checkout",
                "payment_type": PaymentMethod.PAYMENT_TYPE_GATEWAY,
                "instructions": "Pague com Mercado Pago.",
                "account_target": "",
                "is_active": True,
                "sort_order": 5,
            },
        )
        payment_method = PaymentMethod.objects.get(code="mercado_pago")
        mock_post.return_value.status_code = 201
        mock_post.return_value.content = b'{"id":"pref-123"}'
        mock_post.return_value.json.return_value = {
            "id": "pref-123",
            "init_point": "https://www.mercadopago.com/checkout/v1/redirect?pref_id=pref-123",
        }

        response = self.client.post(
            "/api/orders",
            {
                "items": [
                    {
                        "id": self.product.product_code,
                        "size": self.variant.size,
                        "qty": 1,
                    }
                ],
                "payment_method": payment_method.code,
                "customer_name": "Comprador Teste",
                "customer_email": "comprador@example.com",
                "customer_phone": "11999990000",
                "shipping_postal_code": "01001-000",
                "shipping_state": "SP",
                "shipping_city": "Sao Paulo",
                "shipping_address_line1": "Rua Exemplo, 123",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        payload = response.json()
        self.assertEqual(payload["payment_provider"], "mercadopago")
        self.assertEqual(payload["payment_reference"], "pref-123")
        self.assertIn("mercadopago.com", payload["payment_checkout_url"])

    def test_cancel_my_order_marks_it_canceled(self):
        starting_stock = self.variant.stock_quantity

        create_response = self.client.post(
            "/api/orders",
            {
                "items": [
                    {
                        "id": self.product.product_code,
                        "size": self.variant.size,
                        "qty": 1,
                    }
                ],
                "payment_method": self.payment_method.code,
                "customer_name": "Comprador Teste",
                "customer_email": "comprador@example.com",
                "customer_phone": "11999990000",
                "shipping_postal_code": "01001-000",
                "shipping_state": "SP",
                "shipping_city": "Sao Paulo",
                "shipping_address_line1": "Rua Exemplo, 123",
            },
            format="json",
        )
        order_code = create_response.json()["id"]

        cancel_response = self.client.post(f"/api/orders/me/{order_code}/cancel")

        self.assertEqual(cancel_response.status_code, 200)
        payload = cancel_response.json()
        self.assertEqual(payload["order_status"], Order.STATUS_CANCELED)
        self.assertEqual(payload["payment_status"], Order.PAYMENT_STATUS_FAILED)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, starting_stock)

    def test_create_order_blocks_insufficient_stock(self):
        self.variant.stock_quantity = 1
        self.variant.save(update_fields=["stock_quantity"])

        response = self.client.post(
            "/api/orders",
            {
                "items": [
                    {
                        "id": self.product.product_code,
                        "size": self.variant.size,
                        "qty": 2,
                    }
                ],
                "payment_method": self.payment_method.code,
                "customer_name": "Comprador Teste",
                "customer_email": "comprador@example.com",
                "customer_phone": "11999990000",
                "shipping_postal_code": "01001-000",
                "shipping_state": "SP",
                "shipping_city": "Sao Paulo",
                "shipping_address_line1": "Rua Exemplo, 123",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("Estoque insuficiente", response.json()["detail"])

    def test_cannot_cancel_paid_order(self):
        order = Order.objects.create(
            user=self.user,
            order_code="ord-paid001",
            customer_name="Comprador Teste",
            customer_email="comprador@example.com",
            payment_status=Order.PAYMENT_STATUS_PAID,
            order_status=Order.STATUS_OPEN,
            total=100,
        )

        response = self.client.post(f"/api/orders/me/{order.order_code}/cancel")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "Pedidos pagos nao podem ser cancelados automaticamente",
        )


class AdminProductManagementTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin_user = get_user_model().objects.create_user(
            username="admin-produtos",
            email="admin@example.com",
            password="senha12345",
            is_staff=True,
        )
        self.regular_user = get_user_model().objects.create_user(
            username="cliente-sem-admin",
            email="cliente@example.com",
            password="senha12345",
        )
        self.operator_user = get_user_model().objects.create_user(
            username="operador-catalogo",
            email="operador@example.com",
            password="senha12345",
        )
        operator_group, _ = Group.objects.get_or_create(name="operador")
        self.operator_user.groups.add(operator_group)
        self.product = Product.objects.create(
            product_code="admin-01",
            name="Produto Admin",
            price=300,
            category="Gestao",
            colors=["Preto"],
            tag="Base",
            image="https://example.com/admin.jpg",
            sizes=["P", "M"],
            description="Produto administravel.",
            is_active=True,
            sort_order=10,
        )
        self.variant_p = ProductVariant.objects.create(
            product=self.product,
            size="P",
            stock_quantity=4,
            is_active=True,
            sort_order=10,
        )
        self.variant_m = ProductVariant.objects.create(
            product=self.product,
            size="M",
            stock_quantity=2,
            is_active=True,
            sort_order=20,
        )

    def test_admin_products_requires_staff(self):
        self.client.force_authenticate(user=self.regular_user)

        response = self.client.get("/api/admin/products")

        self.assertEqual(response.status_code, 403)

    def test_admin_products_requires_authentication(self):
        response = self.client.get("/api/admin/products")

        self.assertEqual(response.status_code, 401)

    def test_admin_can_list_products_with_variants(self):
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.get("/api/admin/products")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(len(payload), 1)
        self.assertEqual(payload[0]["product_code"], self.product.product_code)
        self.assertEqual(payload[0]["available_stock"], 6)
        self.assertEqual(len(payload[0]["variants"]), 2)

    def test_admin_can_create_product_with_variants(self):
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.post(
            "/api/admin/products",
            {
                "product_code": "admin-02",
                "name": "Novo Produto",
                "price": 450,
                "category": "Novos",
                "colors": ["Areia", "Terracota"],
                "tag": "Novo",
                "image": "https://example.com/novo.jpg",
                "description": "Produto novo para gestao.",
                "is_active": True,
                "sort_order": 30,
                "variants": [
                    {
                        "size": "M",
                        "stock_quantity": 8,
                        "is_active": True,
                        "sort_order": 10,
                    },
                    {
                        "size": "G",
                        "stock_quantity": 3,
                        "is_active": True,
                        "sort_order": 20,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        payload = response.json()
        self.assertEqual(payload["product_code"], "admin-02")
        self.assertEqual(payload["available_stock"], 11)
        self.assertEqual(Product.objects.filter(product_code="admin-02").count(), 1)
        self.assertEqual(
            ProductVariant.objects.filter(product__product_code="admin-02").count(), 2
        )

    def test_admin_can_update_product_and_variants(self):
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.patch(
            f"/api/admin/products/{self.product.product_code}",
            {
                "name": "Produto Atualizado",
                "is_active": False,
                "variants": [
                    {
                        "id": self.variant_p.id,
                        "size": "P",
                        "stock_quantity": 10,
                        "is_active": True,
                        "sort_order": 10,
                    },
                    {
                        "size": "GG",
                        "stock_quantity": 1,
                        "is_active": True,
                        "sort_order": 30,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["name"], "Produto Atualizado")
        self.assertFalse(payload["is_active"])
        self.assertEqual(len(payload["variants"]), 2)
        self.product.refresh_from_db()
        self.assertEqual(self.product.name, "Produto Atualizado")
        self.assertFalse(self.product.is_active)
        self.assertTrue(
            ProductVariant.objects.filter(product=self.product, size="GG").exists()
        )
        self.assertFalse(
            ProductVariant.objects.filter(product=self.product, size="M").exists()
        )

    def test_admin_can_update_variant_stock(self):
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.patch(
            f"/api/admin/products/{self.product.product_code}/variants/{self.variant_p.id}/stock",
            {
                "stock_quantity": 12,
                "is_active": False,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.variant_p.refresh_from_db()
        self.assertEqual(self.variant_p.stock_quantity, 12)
        self.assertFalse(self.variant_p.is_active)
        self.assertEqual(payload["available_stock"], 2)

    def test_operator_can_update_variant_stock(self):
        self.client.force_authenticate(user=self.operator_user)

        response = self.client.patch(
            f"/api/admin/products/{self.product.product_code}/variants/{self.variant_p.id}/stock",
            {"stock_quantity": 7},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.variant_p.refresh_from_db()
        self.assertEqual(self.variant_p.stock_quantity, 7)

    def test_operator_cannot_create_or_change_catalog_data(self):
        self.client.force_authenticate(user=self.operator_user)

        response = self.client.post(
            "/api/admin/products",
            {
                "product_code": "admin-op-01",
                "name": "Produto Operador",
                "price": 250,
                "category": "Teste",
                "colors": ["Preto"],
                "tag": "Novo",
                "image": "https://example.com/op.jpg",
                "description": "Produto",
                "variants": [
                    {
                        "size": "M",
                        "stock_quantity": 2,
                        "is_active": True,
                        "sort_order": 10,
                    }
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_can_delete_product(self):
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.delete(
            f"/api/admin/products/{self.product.product_code}"
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Product.objects.filter(pk=self.product.pk).exists())

    def test_admin_cannot_keep_product_active_without_active_variants(self):
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.patch(
            f"/api/admin/products/{self.product.product_code}",
            {
                "is_active": True,
                "variants": [
                    {
                        "id": self.variant_p.id,
                        "size": "P",
                        "stock_quantity": 4,
                        "is_active": False,
                        "sort_order": 10,
                    },
                    {
                        "id": self.variant_m.id,
                        "size": "M",
                        "stock_quantity": 2,
                        "is_active": False,
                        "sort_order": 20,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("variante ativa", str(response.json()))

    def test_admin_can_upload_product_image(self):
        self.client.force_authenticate(user=self.admin_user)
        image_bytes = (
            b"\x89PNG\r\n\x1a\n"
            b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
            b"\x00\x00\x00\x0cIDAT\x08\x99c```\x00\x00\x00\x04\x00\x01\xf6\x178U"
            b"\x00\x00\x00\x00IEND\xaeB`\x82"
        )
        uploaded = SimpleUploadedFile(
            "produto.png", image_bytes, content_type="image/png"
        )

        response = self.client.post("/api/admin/uploads/image", {"file": uploaded})

        self.assertEqual(response.status_code, 200)
        self.assertIn("/media/products/", response.json()["url"])


class MercadoPagoWebhookTests(TestCase):
    @patch("catalog.views.requests.get")
    @patch.dict("os.environ", {"MERCADO_PAGO_ACCESS_TOKEN": "test-token"}, clear=False)
    def test_webhook_marks_order_paid(self, mock_get):
        payment_method = PaymentMethod.objects.create(
            code="mercado_pago",
            name="Mercado Pago Checkout",
            payment_type=PaymentMethod.PAYMENT_TYPE_GATEWAY,
            instructions="Pague com Mercado Pago.",
            account_target="",
            is_active=True,
            sort_order=5,
        )
        order = Order.objects.create(
            order_code="ord-mp001",
            customer_name="Cliente",
            customer_email="cliente@example.com",
            payment_method=payment_method,
            payment_status=Order.PAYMENT_STATUS_AWAITING,
            total=100,
        )
        client = APIClient()

        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = {
            "id": 999,
            "external_reference": order.order_code,
            "status": "approved",
        }

        response = client.post("/api/payments/mercadopago/webhook?data.id=999")

        self.assertEqual(response.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.payment_status, Order.PAYMENT_STATUS_PAID)
        self.assertEqual(order.payment_reference, "999")
