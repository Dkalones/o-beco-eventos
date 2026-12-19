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

A versão atual usa `localStorage` no navegador para autenticação e dados. Portanto, usuários e registros não são compartilhados entre navegadores/dispositivos e podem ser perdidos ao limpar os dados do navegador. A publicação na Vercel hospeda a aplicação, mas não transforma `localStorage` em banco de dados central. Para uso multiusuário real, é necessário conectar PostgreSQL/Supabase e transferir autenticação e persistência para o servidor.
