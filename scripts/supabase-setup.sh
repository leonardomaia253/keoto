#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: bash scripts/supabase-setup.sh <project-ref>"
  echo "Links your Supabase project, applies migrations, stores optional API keys, and deploys Edge Functions."
}
if [[ $# -ne 1 ]]; then usage; exit 2; fi
if ! command -v supabase >/dev/null 2>&1; then
  echo "Install Supabase CLI: https://supabase.com/docs/guides/cli"
  exit 1
fi

supabase login
supabase link --project-ref "$1"
supabase db push --yes

# Use a short-lived local env file for secrets. It is deleted even if a command fails.
secret_file="$(mktemp)"
chmod 600 "$secret_file"
cleanup() { rm -f "$secret_file"; }
trap cleanup EXIT

read -rsp "Gemini API key (optional; required for brand generation): " GEMINI_API_KEY
printf '\n'
if [[ -n "$GEMINI_API_KEY" ]]; then printf 'GEMINI_API_KEY=%s\n' "$GEMINI_API_KEY" >> "$secret_file"; fi
unset GEMINI_API_KEY

read -rsp "OpenAI API key (optional, for generated images; press Enter to skip): " OPENAI_API_KEY
printf '\n'
if [[ -n "$OPENAI_API_KEY" ]]; then printf 'OPENAI_API_KEY=%s\n' "$OPENAI_API_KEY" >> "$secret_file"; fi
unset OPENAI_API_KEY

read -rp "Frontend origin for CORS (optional, e.g. https://clipa.example.com): " APP_ORIGIN
if [[ -n "$APP_ORIGIN" ]]; then printf 'APP_ORIGIN=%s\n' "$APP_ORIGIN" >> "$secret_file"; fi
unset APP_ORIGIN

if [[ -s "$secret_file" ]]; then SUPABASE_YES=1 supabase secrets set --env-file "$secret_file"; fi
supabase functions deploy generate-brand
echo "Migrations applied and generate-brand deployed to your Supabase project."

