# Sistema de Seleção de Fotos para Estúdio Fotográfico

Sistema web completo (estilo Selpics) para seleção de fotos por clientes, com processamento automático de imagens via `sharp` (conversão para WebP + marca d'água), exportação rápida para Adobe Lightroom e envio de resumo para WhatsApp.

## Stack Tecnológica
- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Banco de Dados:** PostgreSQL + Prisma ORM
- **Processamento de Imagem:** `sharp` (WebP + marca d'água em texto ou PNG)
- **Armazenamento:** Disco Local (Volume Persistente) ou S3 / Cloudflare R2
- **Autenticação:** JWT em cookies HTTP-only (`jose`)

---

## Deploy no Coolify (Passo a Passo)

### 1. Banco de Dados PostgreSQL
1. No painel do **Coolify**, acesse seu projeto e clique em **+ New Resource** -> **Databases** -> **PostgreSQL**.
2. Inicie o banco e copie a **Internal Connection String** (`DATABASE_URL`), por exemplo:
   `postgresql://postgres:SUA_SENHA@postgres-uuid:5432/postgres?schema=public`

### 2. Aplicação Next.js via Git + Dockerfile
1. No mesmo projeto no Coolify, clique em **+ New Resource** -> **Application** -> selecione seu repositório Git.
2. Em **Build Pack**, selecione **Dockerfile**.
3. Em **Ports Exposes**, informe `3000`.
4. Em **Healthcheck**, configure:
   - **Path:** `/api/health`
   - **Port:** `3000`

### 3. Volume Persistente (Armazenamento Local)
1. Na aba **Storages** da sua aplicação no Coolify, clique em **+ Add**.
2. Configure:
   - **Name:** `uploads`
   - **Destination Path:** `/app/uploads`
3. *(Opcional)* Se preferir usar **Cloudflare R2 / AWS S3**, defina `STORAGE_TYPE="s3"` e preencha as variáveis `S3_*`.

### 4. Variáveis de Ambiente
Na aba **Environment Variables**, adicione as variáveis baseadas no arquivo `.env.example`:

```env
DATABASE_URL="postgresql://postgres:SUA_SENHA@postgres-uuid:5432/postgres?schema=public"
JWT_SECRET="sua-chave-secreta-longa-minimo-32-caracteres"
ADMIN_EMAIL="fotografo@seuestudio.com"
ADMIN_PASSWORD="sua-senha-forte-aqui"
NEXT_PUBLIC_APP_URL="https://selecao.seuestudio.com"
STORAGE_TYPE="local"
UPLOAD_DIR="/app/uploads"
```

### 5. Deploy
Clique em **Deploy**. O `entrypoint.sh` executará automaticamente `npx prisma migrate deploy` antes de iniciar o servidor Next.js (`node server.js`).

---

## Desenvolvimento Local

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Acesse:
- Painel do Fotógrafo: `http://localhost:3000/admin`
- Healthcheck: `http://localhost:3000/api/health`
