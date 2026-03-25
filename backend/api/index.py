import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DJANGO_SITE_DIR = BASE_DIR / "django_site"

if str(DJANGO_SITE_DIR) not in sys.path:
    sys.path.insert(0, str(DJANGO_SITE_DIR))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "ecommerce_dj.settings")

from django.core.wsgi import get_wsgi_application  # noqa: E402

# Vercel Python runtime expects a top-level variable named `app`.
app = get_wsgi_application()
