#!/bin/bash
set -euo pipefail

echo "Starting production server..."

echo "Running database migrations..."
node dist/core/database/migrate.js

echo "Starting server..."
node dist/index.js
