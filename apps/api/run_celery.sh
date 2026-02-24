#!/bin/bash
cd "$(dirname "$0")"
celery -A app.celery_app worker -l info
