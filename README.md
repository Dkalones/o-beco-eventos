# OBECO Eventos

Aplicação de gestão de eventos construída com React 19 e TanStack Start.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Produção: Cloudflare Workers + D1

A aplicação é hospedada no Cloudflare Workers. O banco D1 `o-beco-eventos` já foi criado e o schema inicial aplicado. Ele começa vazio, sem importar os registros de teste que existiam no armazenamento anterior.

O binding `DB` está configurado em `wrangler.jsonc`. Usuários, sessões e registros do sistema são armazenados no D1. O navegador acessa os dados pela API interna `/api/storage`; o banco permanece no servidor.

### Publicar

```bash
npm install
npm run deploy
```

### Segurança

Senhas são protegidas por PBKDF2-SHA256. As sessões usam tokens aleatórios armazenados como hash no D1 e cookie HttpOnly, Secure e SameSite=Lax.
