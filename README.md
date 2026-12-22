# OBECO Eventos

Aplicação de gestão de eventos construída com React 19 e TanStack Start.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Cloudflare Workers + D1

O app é hospedado no Cloudflare Workers. O banco D1 armazena usuários, sessões e registros do sistema (reservas, clientes, espaços, pagamentos, despesas e biblioteca de custos) em tabelas SQLite. O navegador continua usando a API interna `/api/storage`; credenciais e dados do banco nunca são enviados ao cliente.

### Criar o banco D1

1. No terminal, execute `npx wrangler d1 create o-beco-eventos`.
2. Copie o `database_id` retornado e substitua `SUBSTITUA_PELO_ID_DO_D1` no `wrangler.jsonc`.
3. Execute `npx wrangler d1 migrations apply o-beco-eventos --remote` para criar as tabelas.
4. Execute `npm install` e depois `npm run deploy`.

Para desenvolvimento local, use `npx wrangler d1 migrations apply o-beco-eventos --local` e `npm run dev`.

### Migração dos dados antigos

A rota de login mantém a importação de contas e registros locais legados: no primeiro login, o navegador envia o snapshot local e o servidor só importa a conta depois de validar a senha antiga. A importação não apaga os dados locais. Os dados que estavam exclusivamente no Vercel Blob precisam ser exportados do Blob antes de desligar o projeto Vercel; eles não são baixados automaticamente pelo navegador.

### Segurança

Senhas continuam protegidas por PBKDF2-SHA256 (150.000 iterações). As sessões usam tokens aleatórios armazenados como hash no D1 e cookie HttpOnly, Secure e SameSite=Lax. O banco é acessado somente no Worker por meio do binding D1 `DB`.
