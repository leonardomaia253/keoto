$ErrorActionPreference = 'Stop'
if ($args.Count -ne 1) {
  Write-Output 'Usage: .\scripts\supabase-setup.ps1 <project-ref>'
  exit 2
}
$projectRef = $args[0]
if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
  throw 'Install Supabase CLI: https://supabase.com/docs/guides/cli'
}

& supabase login
if ($LASTEXITCODE -ne 0) { throw 'Supabase login failed.' }
& supabase link --project-ref $projectRef
if ($LASTEXITCODE -ne 0) { throw 'Could not link the Supabase project.' }
& supabase db push --yes
if ($LASTEXITCODE -ne 0) { throw 'Database migrations failed.' }

$secretLines = [System.Collections.Generic.List[string]]::new()
function Read-Secret([string]$Prompt, [string]$Name) {
  $secure = Read-Host $Prompt -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  if (-not [string]::IsNullOrWhiteSpace($plain)) { $script:secretLines.Add("$Name=$plain") }
  $plain = $null
}

$tempSecrets = [System.IO.Path]::GetTempFileName()
try {
  Read-Secret 'Gemini API key (optional; required for brand generation)' 'GEMINI_API_KEY'
  Read-Secret 'OpenAI API key (optional; for generated images)' 'OPENAI_API_KEY'
  $origin = Read-Host 'Frontend origin for CORS (optional, e.g. https://clipa.example.com)'
  if (-not [string]::IsNullOrWhiteSpace($origin)) { $secretLines.Add("APP_ORIGIN=$origin") }
  [System.IO.File]::WriteAllLines($tempSecrets, $secretLines, [System.Text.Encoding]::ASCII)
  if ($secretLines.Count -gt 0) {
    $env:SUPABASE_YES = '1'
    & supabase secrets set --env-file $tempSecrets
    Remove-Item Env:SUPABASE_YES
    if ($LASTEXITCODE -ne 0) { throw 'Could not save secrets to Supabase.' }
  }
  & supabase functions deploy generate-brand
  if ($LASTEXITCODE -ne 0) { throw 'Edge Function deployment failed.' }
  Write-Output 'Migrations applied and generate-brand deployed to your Supabase project.'
}
finally {
  Remove-Item -LiteralPath $tempSecrets -Force -ErrorAction SilentlyContinue
  $secretLines.Clear()
}

