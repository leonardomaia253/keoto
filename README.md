# Clipa

Clipa é um template open source para monitorar canais de vídeo, organizar cortes e gerar identidade de marca. Cada pessoa que clonar o repositório conecta seu próprio projeto Supabase e suas próprias chaves. Nenhuma credencial de produção é compartilhada pelo repositório.

## Stack

- Frontend: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion e GSAP.
- Backend serverless: Supabase PostgreSQL, Auth, Realtime, Storage, migrations e Edge Functions.
- Worker opcional: Python, `yt-dlp`, Whisper e FFmpeg.

## Pré-requisitos

- Node.js 22+ e pnpm 11.25+ (`corepack enable` ou `npm install --global pnpm@11.25.0`).
- Um projeto Supabase (Cloud ou local).
- [Supabase CLI](https://supabase.com/docs/guides/cli).
- Chave Gemini para usar geração de identidade. OpenAI é opcional para gerar imagens.

## Instalação de um clone

1. Crie um projeto Supabase próprio e copie o **project ref**.
2. Na raiz do clone, execute um dos scripts:

   - Windows PowerShell: `powershell -ExecutionPolicy Bypass -File .\scripts\supabase-setup.ps1 SEU_PROJECT_REF`
   - macOS/Linux/Git Bash: `bash scripts/supabase-setup.sh SEU_PROJECT_REF`

3. O script autentica a Supabase CLI, vincula o projeto, aplica migrations pendentes, grava os secrets informados no Supabase e publica `generate-brand`.
4. Copie a Project URL e a anon/publishable key de **Project Settings → API** para `frontend/.env.local`, usando `frontend/.env.example` como modelo.
5. Instale e inicie a aplicação: `cd frontend && pnpm install --frozen-lockfile && pnpm run dev`.
6. Crie seu usuário em **Authentication → Users** no dashboard Supabase e entre na tela de login.

Gemini e OpenAI são opcionais durante o setup. Sem `GEMINI_API_KEY`, a Edge Function de branding informa que a chave precisa ser configurada. Em produção, informe a origem publicada quando o setup pedir `APP_ORIGIN` para restringir CORS. Os scripts removem o arquivo temporário de secrets ao terminar.

## Migrations e secrets

As migrations versionadas em `supabase/migrations/` são a fonte de verdade do banco. Crie arquivos com timestamps crescentes e não edite migrations já aplicadas. Após alterações, rode `powershell -ExecutionPolicy Bypass -File .\scripts\supabase-deploy.ps1` ou `bash scripts/supabase-deploy.sh`. A CLI aplica apenas migrations pendentes e publica as Edge Functions.

Para uma primeira configuração manual:

```sh
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase db push
supabase functions deploy generate-brand
```

Para cadastrar ou rotacionar secrets fora dos scripts, use um arquivo `.env` local ignorado pelo Git e `supabase secrets set --env-file CAMINHO_DO_ARQUIVO`. Evite incluir chaves diretamente na linha de comando para não deixá-las no histórico do shell.

Nunca coloque `SUPABASE_SERVICE_ROLE_KEY`, Gemini ou OpenAI em variáveis `VITE_*`. A chave anon/publishable é pública. `service_role` é usada apenas pelo worker no servidor.

## O que é provisionado

- `supabase/migrations/`: tabelas, índices, isolamento RLS por `auth.uid()`, relações por usuário, Realtime e bucket privado `clips`.
- `supabase/functions/generate-brand/`: Edge Function que exige JWT, valida a entrada e usa Gemini; OpenAI é opcional para imagens.
- `supabase/config.toml`: configuração da CLI e validação JWT obrigatória.
- `scripts/`: setup inicial e deploy incremental para PowerShell e Bash.

## Supabase local

Com Docker e CLI instalados:

```sh
supabase start
supabase db reset
supabase functions serve generate-brand --env-file supabase/functions/.env
supabase test db
```

Use `supabase/functions/.env.example` como modelo para criar `supabase/functions/.env`; esse arquivo é ignorado pelo Git. O dashboard local mostra a URL e as chaves para preencher `frontend/.env.local`.

## Testes e automações

`.github/workflows/regression-and-deploy.yml` executa em pushes à `main` e pull requests:

- build de produção do frontend com lockfile pnpm;
- verificação de tipos da Edge Function via Deno;
- inicialização do Supabase local e 33 asserções pgTAP em `supabase/tests/`.

Para deploy automático em pushes à `main`, defina a variável GitHub `SUPABASE_DEPLOY_ENABLED=true` e cadastre os secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF` e `SUPABASE_DB_PASSWORD`. Depois dos checks, o workflow aplica migrations e publica as Edge Functions. Também é possível iniciar o deploy por `workflow_dispatch`. As chaves Gemini/OpenAI ficam no secret store do projeto Supabase, separadas das credenciais do GitHub.

## Worker opcional

A interface, as migrations e a Edge Function não precisam do worker. Para monitorar/processar vídeos, instale `backend/requirements.txt`, copie `backend/.env.example` para `backend/.env` e rode `python main.py`. O worker precisa de `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, Gemini, FFmpeg e Whisper. A publicação social continua dependendo da implementação de OAuth oficial de cada plataforma.

O endpoint FastAPI em `backend/api.py` é uma alternativa de branding para quem hospedar a própria API. O frontend padrão usa a Edge Function Supabase.

## Build

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm run dev
pnpm run build
```
