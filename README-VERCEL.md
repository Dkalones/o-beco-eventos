# Publicar OBECO Eventos na Vercel

## Configuração do projeto
- Framework Preset: TanStack Start (detectado automaticamente)
- Root Directory: diretório onde está este `package.json`
- Build Command: `npm run build`
- Output Directory: automático (não preencher)
- Node.js: 20.19 ou superior

## Publicação
1. Envie esta pasta para um repositório GitHub.
2. Na Vercel, escolha **Add New → Project** e importe o repositório.
3. Confira as configurações acima e clique em **Deploy**.

A configuração usa Nitro (`nitro/vite`) para gerar as funções server-side da Vercel. Não use `wrangler deploy` nem o preset Cloudflare.

## Limitação importante dos dados nesta versão
O adaptador de autenticação e entidades desta versão usa `localStorage`. Isso permite publicar e abrir o sistema na Vercel, mas cada navegador/dispositivo terá seus próprios usuários e dados. Não é banco compartilhado, não oferece sessão segura no servidor e não deve ser usado como sistema multiusuário em produção. Para isso, conecte PostgreSQL/Supabase e mova autenticação e operações de dados para funções server-side antes de cadastrar dados reais.
