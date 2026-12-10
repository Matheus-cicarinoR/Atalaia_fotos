#!/bin/sh
set -e

echo "Executando migrations do Prisma..."
npx prisma migrate deploy || npx prisma db push --accept-data-loss

echo "Iniciando servidor Next.js..."
exec node server.js
