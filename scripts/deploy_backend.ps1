param(
  [switch]$SkipChecks
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $projectRoot "backend\\django_site"
$pythonBin = Join-Path $projectRoot ".venv\\Scripts\\python.exe"

if (!(Test-Path $pythonBin)) {
  $pythonBin = "python"
}

if (-not $env:RENDER_DEPLOY_HOOK_URL) {
  throw "Defina RENDER_DEPLOY_HOOK_URL antes de executar deploy_backend.ps1."
}

if (-not $SkipChecks) {
  Push-Location $backendDir
  try {
    & $pythonBin manage.py check --deploy --fail-level WARNING
    if ($LASTEXITCODE -ne 0) { throw "Falha no check --deploy." }
  }
  finally {
    Pop-Location
  }
}

Invoke-RestMethod -Method Post -Uri $env:RENDER_DEPLOY_HOOK_URL | Out-Null
Write-Host "Deploy do backend solicitado no Render."
