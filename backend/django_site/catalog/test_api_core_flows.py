from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from .models import PaymentMethod, Product, ProductVariant


class AuthenticationApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = get_user_model().objects.create_user(
            username="cliente-login",
            email="cliente-login@example.com",
            password="senha12345",
        )

    def test_token_obtain_pair_returns_access_and_sets_refresh_cookie(self):
        response = self.client.post(
            "/api/auth/token/",
            {"username": self.user.username, "password": "senha12345"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertIn("access", payload)
        self.assertIn("user", payload)
        self.assertNotIn("refresh", payload)
        self.assertIn("refresh_token", response.cookies)

    def test_register_rejects_duplicated_email(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "novo-usuario",
                "email": self.user.email,
                "password": "senha12345",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json().get("detail"), "Email ja cadastrado")

    def test_refresh_uses_http_only_cookie(self):
        login_response = self.client.post(
            "/api/auth/token/",
            {"username": self.user.username, "password": "senha12345"},
            format="json",
        )
        self.assertEqual(login_response.status_code, 200)

        refresh_response = self.client.post(
            "/api/auth/token/refresh/", {}, format="json"
        )

        self.assertEqual(refresh_response.status_code, 200)
        self.assertIn("access", refresh_response.json())

    def test_logout_invalidates_refresh_cookie(self):
        login_response = self.client.post(
            "/api/auth/token/",
            {"username": self.user.username, "password": "senha12345"},
            format="json",
        )
        self.assertEqual(login_response.status_code, 200)

        logout_response = self.client.post("/api/auth/logout/", {}, format="json")
        self.assertEqual(logout_response.status_code, 200)

        refresh_response = self.client.post(
            "/api/auth/token/refresh/", {}, format="json"
        )
        self.assertEqual(refresh_response.status_code, 401)


class OrderBusinessRuleApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.product = Product.objects.create(
            product_code="order-flow-01",
            name="Produto fluxo pedido",
            price=250,
            category="Teste",
            colors=["Azul"],
            tag="Base",
            image="https://example.com/order-flow.jpg",
            sizes=["M"],
            description="Produto para teste de fluxo de pedido.",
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
            instructions="Pague com Pix.",
            account_target="chave-pix",
            is_active=True,
            sort_order=10,
        )

    def _order_payload(self, payment_method: str):
        return {
            "items": [
                {"id": self.product.product_code, "size": self.variant.size, "qty": 1}
            ],
            "payment_method": payment_method,
            "customer_name": "Comprador Fluxo",
            "customer_email": "comprador.fluxo@example.com",
            "customer_phone": "11999990000",
            "shipping_postal_code": "01001-000",
            "shipping_state": "SP",
            "shipping_city": "Sao Paulo",
            "shipping_address_line1": "Rua Exemplo, 123",
        }

    def test_rejects_invalid_payment_method_when_methods_are_active(self):
        response = self.client.post(
            "/api/orders",
            self._order_payload(payment_method="invalido"),
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json().get("detail"), "Metodo de pagamento invalido")

    def test_decrements_stock_after_successful_order(self):
        start_stock = self.variant.stock_quantity

        response = self.client.post(
            "/api/orders",
            self._order_payload(payment_method=self.payment_method.code),
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, start_stock - 1)
