"""
URL configuration for ecommerce_dj project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from .health import healthcheck

urlpatterns = [
    path("health/", healthcheck, name="health"),
    path("healthz/", healthcheck, name="healthz"),
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    path(
        "api/v1/",
        include(("catalog.api.v1.urls", "catalog_api_v1"), namespace="catalog-api-v1"),
    ),
    path(
        "api/v2/",
        include(("catalog.api.v2.urls", "catalog_api_v2"), namespace="catalog-api-v2"),
    ),
    # Legacy alias for backward compatibility. Keep until clients migrate to /api/v1/.
    path(
        "api/",
        include(("catalog.api.v1.urls", "catalog_api_legacy"), namespace="catalog-api"),
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
