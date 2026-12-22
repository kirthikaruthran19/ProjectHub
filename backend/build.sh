#!/usr/bin/env bash

set -o errexit

echo "Installing ProjectHub dependencies..."

pip install -r requirements.txt

echo "Collecting static files..."

python manage.py collectstatic --noinput

echo "ProjectHub build completed successfully."