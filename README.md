# OBECO Eventos

Aplicação de gestão de eventos construída com React 19 e TanStack Start.

## Desenvolvimento local

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy na Vercel

O projeto usa Nitro (`nitro/vite`) como camada de implantação do TanStack Start. Importe o repositório na Vercel e mantenha o Framework Preset como **TanStack Start**. O arquivo `vercel.json` já declara esse preset. Deixe o diretório de saída automático.

Consulte `README-VERCEL.md` para as etapas de publicação.

## Dados e autenticação

A aplicação utiliza uma API server-side em `/api/storage` e o **Vercel Blob privado** para persistir usuários e registros de eventos, reservas, clientes, espaços, pagamentos, despesas e biblioteca de custos. Os dados são compartilhados entre usuários e dispositivos que acessam o mesmo projeto.

A autenticação usa usuário e senha, senha armazenada com PBKDF2 e sessão em cookie HttpOnly. O navegador pode enviar um snapshot dos dados locais antigos no primeiro login para migração da conta; depois da migração, as operações normais são feitas no servidor e persistidas no Blob.

A conexão usa as variáveis geradas pela integração do Blob na Vercel: `BLOB_STORE_ID` e `VERCEL_OIDC_TOKEN` (fornecida pelo runtime da Vercel). Não coloque credenciais Blob em variáveis `VITE_*` nem no código do navegador.

**Importante:** o Vercel Blob é armazenamento de objetos, não um banco relacional. A API atual grava o estado da aplicação em um único arquivo JSON privado. Para uso com muitos usuários escrevendo simultaneamente, será necessário migrar para um banco transacional.
