FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt /tmp/requirements.txt
RUN pip install --upgrade pip \
    && pip install -r /tmp/requirements.txt


FROM base AS dev
ENV APP_ENV=development \
    PORT=8000

COPY backend/django_site /app
RUN chmod +x /app/entrypoint.sh

EXPOSE 8000
CMD ["/app/entrypoint.sh"]


FROM base AS production
ENV APP_ENV=production \
    PORT=8000

RUN addgroup --system django \
    && adduser --system --ingroup django django

COPY backend/django_site /app
RUN chmod +x /app/entrypoint.sh \
    && chown -R django:django /app

USER django

EXPOSE 8000
CMD ["/app/entrypoint.sh"]
