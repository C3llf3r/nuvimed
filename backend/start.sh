#!/bin/bash
cd /var/www/apps/mediband/backend
source venv/bin/activate
exec venv/bin/uvicorn main:app --host 127.0.0.1 --port 8008 --workers 2
