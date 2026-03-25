import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Creates or updates the initial admin user for Django admin access."

    def handle(self, *args, **options):
        enabled = os.getenv("BOOTSTRAP_ADMIN_USER", "False").strip().lower() in {
            "1",
            "true",
            "yes",
            "on",
        }
        if not enabled:
            self.stdout.write(
                "BOOTSTRAP_ADMIN_USER is disabled; skipping admin bootstrap."
            )
            return

        username = os.getenv("ADMIN_USERNAME", "admin").strip() or "admin"
        email = (
            os.getenv("ADMIN_EMAIL", "admin@example.com").strip() or "admin@example.com"
        )
        password = os.getenv("ADMIN_PASSWORD", "admin12345")

        user_model = get_user_model()
        user, created = user_model.objects.get_or_create(
            username=username,
            defaults={"email": email, "is_staff": True, "is_superuser": True},
        )

        user.email = email
        user.is_staff = True
        user.is_superuser = True
        user.set_password(password)
        user.save(update_fields=["email", "is_staff", "is_superuser", "password"])

        action = "Created" if created else "Updated"
        self.stdout.write(f"{action} admin user '{username}'.")
