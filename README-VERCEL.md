# Publicar OBECO Eventos na Vercel

## Configuração do projeto

- Framework Preset: TanStack Start
- Root Directory: diretório onde está este `package.json`
- Build Command: `npm run build`
- Output Directory: automático
- Node.js: 22 ou superior

## Armazenamento compartilhado

O projeto usa Vercel Blob privado por meio da rota server-side `/api/storage`.

1. Na Vercel, abra **Storage** e conecte o Blob privado ao projeto `o-beco-eventos`.
2. Confirme que a integração disponibiliza `BLOB_STORE_ID` e que o runtime da Vercel fornece `VERCEL_OIDC_TOKEN`.
3. Mantenha as variáveis geradas pela integração nos ambientes Production e Preview.
4. Faça um novo deploy após alterar a conexão.

O código passa explicitamente `storeId` e `oidcToken` às operações `get` e `put`. Isso evita que um token estático de outro Blob conectado ao mesmo projeto selecione o armazenamento errado.

## Publicação

1. Envie as alterações para o GitHub.
2. A Vercel cria automaticamente um deploy a partir da branch conectada.
3. Confira o estado do deploy em **Deployments**.

## Dados e migração

Os dados novos são gravados no arquivo privado `obeco-eventos/data.json`. No primeiro login de cada conta antiga, o navegador envia os registros locais daquela conta para migração. Não limpe o armazenamento local do navegador antes de concluir o primeiro login e confirmar que os registros foram migrados.

O Blob mantém um único documento JSON compartilhado. É adequado para o volume atual do projeto, mas não oferece transações ou bloqueio de escrita; em cenários de muitas gravações simultâneas, um banco de dados transacional é a evolução recomendada.
