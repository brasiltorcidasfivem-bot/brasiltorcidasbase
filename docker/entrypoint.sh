#!/bin/sh
set -e

echo "⚡ LIFE OS — Iniciando..."

echo "📦 Executando migrations..."
npx prisma migrate deploy 2>/dev/null || npx prisma db push --accept-data-loss

echo "🌱 Executando seed (se necessário)..."
npx prisma db seed 2>/dev/null || true

echo "🚀 Iniciando aplicação..."
exec node server.js
