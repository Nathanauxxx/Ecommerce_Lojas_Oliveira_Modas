from django.db import migrations, models


def seed_mercadopago_method(apps, schema_editor):
    PaymentMethod = apps.get_model('catalog', 'PaymentMethod')
    PaymentMethod.objects.update_or_create(
        code='mercado_pago',
        defaults={
            'name': 'Mercado Pago Checkout',
            'payment_type': 'gateway',
            'instructions': 'Pague com Pix, cartao ou boleto em ambiente seguro do Mercado Pago.',
            'account_target': '',
            'is_active': True,
            'sort_order': 5,
        },
    )


def unseed_mercadopago_method(apps, schema_editor):
    PaymentMethod = apps.get_model('catalog', 'PaymentMethod')
    PaymentMethod.objects.filter(code='mercado_pago').delete()


class Migration(migrations.Migration):

    dependencies = [
        ('catalog', '0006_product_variants_and_checkout_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='order',
            name='payment_checkout_url',
            field=models.URLField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='order',
            name='payment_provider',
            field=models.CharField(blank=True, default='', max_length=40),
        ),
        migrations.AddField(
            model_name='order',
            name='payment_reference',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.RunPython(seed_mercadopago_method, unseed_mercadopago_method),
    ]