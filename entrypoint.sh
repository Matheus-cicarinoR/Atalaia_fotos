#!/bin/sh
set -e

echo "Executando migrations do Prisma..."
prisma db push --skip-generate --accept-data-loss

echo "Iniciando servidor Next.js..."
exec node server.js
