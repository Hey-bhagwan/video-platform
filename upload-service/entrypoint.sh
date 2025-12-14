#!/bin/sh
set -e

echo "Fixing permissions for /data..."
chown -R uploader:uploader /data || true

exec su-exec uploader "$@"
