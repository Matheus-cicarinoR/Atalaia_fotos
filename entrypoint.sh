#!/bin/sh
set -e

echo "Executando migrations do Prisma..."
./node_modules/.bin/prisma migrate deploy || ./node_modules/.bin/prisma db push --accept-data-loss

echo "Iniciando servidor Next.js..."
exec node server.js
