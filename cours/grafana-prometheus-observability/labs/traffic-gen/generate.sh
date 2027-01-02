#!/bin/sh
set -eu
TARGET="${TARGET_URL:-http://pulseshop-api:8080}"
echo "Démarrage du générateur de trafic vers $TARGET ..."

while true; do
  curl -sf "$TARGET/catalog" >/dev/null || true
  curl -sf -X POST "$TARGET/orders" >/dev/null || true
  curl -sf "$TARGET/catalog" >/dev/null || true
  curl -sf -X POST "$TARGET/checkout" >/dev/null || true
  sleep 0.4
done
