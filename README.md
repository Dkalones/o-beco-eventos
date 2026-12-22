# OBECO Eventos

Aplicação de gestão de eventos construída com React 19 e TanStack Start.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Cloudflare Workers + D1

O app é hospedado no Cloudflare Workers. O banco D1 armazena usuários, sessões e registros do sistema (reservas, clientes, espaços, pagamentos, despesas e biblioteca de custos) em tabelas SQLite. O navegador continua usando a API interna `/api/storage`; credenciais e dados do banco nunca são enviados ao cliente.

O banco D1 `o-beco-eventos` já foi criado na conta Cloudflare conectada e o binding `DB` está configurado no `wrangler.jsonc`. O schema inicial também já foi aplicado ao banco remoto.

### Publicar

```bash
npm install
npm run deploy
```

Para desenvolvimento local, execute `npx wrangler d1 migrations apply o-beco-eventos --local` e depois `npm run dev`.

### Migrar os dados que estavam no Vercel Blob

Antes de desligar o projeto Vercel, baixe o arquivo privado `obeco-eventos/data.json` do Vercel Blob (ele contém as contas e os registros compartilhados antigos). Salve-o na raiz do projeto como `data.json` e execute:

```bash
node scripts/import-legacy-json.mjs ./data.json
```

A importação usa `INSERT OR IGNORE`: não sobrescreve contas ou registros que já existam no D1. Depois, confira os dados no sistema antes de remover o armazenamento antigo. O primeiro login também mantém suporte à importação dos snapshots locais antigos do navegador; essa etapa não substitui a importação do arquivo Blob.

### Segurança

Senhas continuam protegidas por PBKDF2-SHA256 (150.000 iterações). As sessões usam tokens aleatórios armazenados como hash no D1 e cookie HttpOnly, Secure e SameSite=Lax. O banco é acessado somente no Worker por meio do binding D1 `DB`.
