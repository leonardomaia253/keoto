#!/usr/bin/env bash
set -euo pipefail

if ! command -v supabase >/dev/null 2>&1; then
  echo "Install Supabase CLI: https://supabase.com/docs/guides/cli"
  exit 1
fi
if [[ ! -f supabase/.temp/project-ref ]]; then
  echo "Link your project first: supabase link --project-ref <your-project-ref>"
  exit 1
fi

supabase db push --yes
supabase functions deploy generate-brand

