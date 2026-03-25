from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType
from django.core.management.base import BaseCommand

from catalog.models import Order, PaymentMethod, Product, ProductVariant


class Command(BaseCommand):
    help = "Cria grupos e permissoes basicas para operacao do ecommerce."

    def handle(self, *args, **options):
        cliente_group, _ = Group.objects.get_or_create(name="cliente")
        operador_group, _ = Group.objects.get_or_create(name="operador")
        gestor_group, _ = Group.objects.get_or_create(name="gestor")

        product_ct = ContentType.objects.get_for_model(Product)
        variant_ct = ContentType.objects.get_for_model(ProductVariant)
        order_ct = ContentType.objects.get_for_model(Order)
        payment_ct = ContentType.objects.get_for_model(PaymentMethod)

        operador_permissions = Permission.objects.filter(
            content_type__in=[product_ct, variant_ct, order_ct],
            codename__in=[
                "view_product",
                "view_productvariant",
                "change_productvariant",
                "view_order",
                "change_order",
            ],
        )
        operador_group.permissions.set(operador_permissions)

        gestor_permissions = Permission.objects.filter(
            content_type__in=[product_ct, variant_ct, order_ct, payment_ct],
            codename__in=[
                "view_product",
                "add_product",
                "change_product",
                "delete_product",
                "view_productvariant",
                "add_productvariant",
                "change_productvariant",
                "delete_productvariant",
                "view_order",
                "change_order",
                "view_paymentmethod",
                "add_paymentmethod",
                "change_paymentmethod",
                "delete_paymentmethod",
            ],
        )
        gestor_group.permissions.set(gestor_permissions)

        cliente_group.permissions.clear()

        self.stdout.write(
            self.style.SUCCESS("Grupos e permissoes bootstrap concluido.")
        )
