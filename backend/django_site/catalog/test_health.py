from unittest.mock import patch

from django.test import TestCase


class HealthcheckTests(TestCase):
    def test_healthz_returns_ok_when_database_is_available(self):
        response = self.client.get("/healthz/")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["status"], "ok")
        self.assertEqual(payload["checks"]["app"]["status"], "ok")
        self.assertEqual(payload["checks"]["database"]["status"], "ok")

    @patch(
        "ecommerce_dj.health._check_database",
        return_value={"status": "error", "error": "database_unavailable"},
    )
    def test_healthz_returns_503_when_database_is_unavailable(self, _mock_db_check):
        response = self.client.get("/healthz/")

        self.assertEqual(response.status_code, 503)
        payload = response.json()
        self.assertEqual(payload["status"], "degraded")
        self.assertEqual(payload["checks"]["database"]["status"], "error")
