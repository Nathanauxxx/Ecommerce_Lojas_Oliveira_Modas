from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('catalog', '0004_seed_products_and_payment_methods'),
    ]

    operations = [
        migrations.AddField(
            model_name='order',
            name='order_status',
            field=models.CharField(
                choices=[('open', 'Aberto'), ('canceled', 'Cancelado'), ('fulfilled', 'Concluido')],
                default='open',
                max_length=24,
            ),
        ),
        migrations.AddField(
            model_name='order',
            name='canceled_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]