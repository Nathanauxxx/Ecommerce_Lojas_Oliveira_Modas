from django.db import migrations


def clear_store_seed_data(apps, schema_editor):
    Product = apps.get_model('catalog', 'Product')
    ProductVariant = apps.get_model('catalog', 'ProductVariant')
    PaymentMethod = apps.get_model('catalog', 'PaymentMethod')

    ProductVariant.objects.all().delete()
    Product.objects.all().delete()
    PaymentMethod.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('catalog', '0007_mercadopago_checkout_support'),
    ]

    operations = [
        migrations.RunPython(clear_store_seed_data, migrations.RunPython.noop),
    ]
