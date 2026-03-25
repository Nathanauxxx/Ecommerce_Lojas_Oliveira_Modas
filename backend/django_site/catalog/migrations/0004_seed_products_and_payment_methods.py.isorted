from django.db import migrations

PRODUCTS = [
    {
        'product_code': 'p-01',
        'name': 'Kaftan Kente Organico',
        'price': 540,
        'category': 'Dress',
        'colors': ['Terracota', 'Dourado'],
        'tag': 'Editorial Afro',
        'image': 'https://images.unsplash.com/photo-1542293787938-4d273c4ff9fb?auto=format&fit=crop&w=900&q=80',
        'sizes': ['P', 'M', 'G'],
        'description': 'Kaftan leve em algodao organico com grafismos inspirados no kente, acabamento debrum e fenda lateral.',
        'sort_order': 10,
    },
    {
        'product_code': 'p-02',
        'name': 'Blazer Indigo Ankara',
        'price': 690,
        'category': 'Alfaiataria',
        'colors': ['Indigo', 'Cobre'],
        'tag': 'Capsule',
        'image': 'https://images.unsplash.com/photo-1542060748-10c28b62716f?auto=format&fit=crop&w=900&q=80',
        'sizes': ['44', '46', '48', '50'],
        'description': 'Blazer sem forro com tecido ankara premium, ombro limpo e botoes em madeira certificada.',
        'sort_order': 20,
    },
    {
        'product_code': 'p-03',
        'name': 'Saia Wrap Dunes',
        'price': 320,
        'category': 'Bottoms',
        'colors': ['Areia', 'Ambar'],
        'tag': 'Nova cor',
        'image': 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80',
        'sizes': ['P', 'M', 'G'],
        'description': 'Saia transpassada em linho e viscose, cintura ajustavel e caimento fluido para dias solares.',
        'sort_order': 30,
    },
    {
        'product_code': 'p-04',
        'name': 'Camisa Palm Raffia',
        'price': 280,
        'category': 'Tops',
        'colors': ['Areia', 'Verde musgo'],
        'tag': 'Essencial',
        'image': 'https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?auto=format&fit=crop&w=900&q=80',
        'sizes': ['P', 'M', 'G'],
        'description': 'Camisa leve com textura de rafia, gola resort e botoes de coco, perfeita para sobreposicoes.',
        'sort_order': 40,
    },
    {
        'product_code': 'p-05',
        'name': 'Macacao Savana Utility',
        'price': 480,
        'category': 'One-piece',
        'colors': ['Caju', 'Preto'],
        'tag': 'Drop limitado',
        'image': 'https://images.unsplash.com/photo-1475180098004-ca77a66827be?auto=format&fit=crop&w=900&q=80',
        'sizes': ['P', 'M', 'G', 'GG'],
        'description': 'Macacao utilitario com cintura ajustavel, bolsos amplos e costura reforcada para uso diario.',
        'sort_order': 50,
    },
    {
        'product_code': 'p-06',
        'name': 'Sandalia Trancada Dowa',
        'price': 260,
        'category': 'Calcados',
        'colors': ['Caramelo', 'Preto'],
        'tag': 'Feito a mao',
        'image': 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=900&q=80',
        'sizes': ['35', '36', '37', '38', '39', '40'],
        'description': 'Sandalia de couro trancado por artesas, palmilha macia e sola de borracha natural.',
        'sort_order': 60,
    },
]

PAYMENT_METHODS = [
    {
        'code': 'pix',
        'name': 'Pix',
        'payment_type': 'pix',
        'instructions': 'Pague via Pix usando a chave configurada abaixo e envie o comprovante para confirmacao.',
        'account_target': 'SUA-CHAVE-PIX-AQUI',
        'sort_order': 10,
    },
    {
        'code': 'transfer',
        'name': 'Transferencia bancaria',
        'payment_type': 'transfer',
        'instructions': 'Use os dados bancarios cadastrados e informe o numero do pedido no comprovante.',
        'account_target': 'Banco / Agencia / Conta',
        'sort_order': 20,
    },
]


def seed_catalog(apps, schema_editor):
    Product = apps.get_model('catalog', 'Product')
    PaymentMethod = apps.get_model('catalog', 'PaymentMethod')

    for product in PRODUCTS:
        Product.objects.update_or_create(
            product_code=product['product_code'],
            defaults=product,
        )

    for payment_method in PAYMENT_METHODS:
        PaymentMethod.objects.update_or_create(
            code=payment_method['code'],
            defaults=payment_method,
        )


def unseed_catalog(apps, schema_editor):
    Product = apps.get_model('catalog', 'Product')
    PaymentMethod = apps.get_model('catalog', 'PaymentMethod')
    Product.objects.filter(product_code__in=[item['product_code'] for item in PRODUCTS]).delete()
    PaymentMethod.objects.filter(code__in=[item['code'] for item in PAYMENT_METHODS]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('catalog', '0003_product_paymentmethod_order_payment_fields'),
    ]

    operations = [
        migrations.RunPython(seed_catalog, unseed_catalog),
    ]
