$ErrorActionPreference = 'Stop'
if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
  throw 'Install Supabase CLI: https://supabase.com/docs/guides/cli'
}
if (-not (Test-Path 'supabase/.temp/project-ref')) {
  throw 'Link your project first: supabase link --project-ref <your-project-ref>'
}
& supabase db push --yes
if ($LASTEXITCODE -ne 0) { throw 'Database migrations failed.' }
& supabase functions deploy generate-brand
if ($LASTEXITCODE -ne 0) { throw 'Edge Function deployment failed.' }

