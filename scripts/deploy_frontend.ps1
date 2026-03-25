param(
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot

Push-Location $projectRoot
try {
  if (-not $SkipBuild) {
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "Falha no build do frontend." }
  }

  if ($env:VERCEL_DEPLOY_HOOK_URL) {
    Invoke-RestMethod -Method Post -Uri $env:VERCEL_DEPLOY_HOOK_URL | Out-Null
    Write-Host "Deploy do frontend solicitado via Deploy Hook."
    return
  }

  if ($env:VERCEL_TOKEN) {
    npx vercel --prod --yes --token $env:VERCEL_TOKEN
  } else {
    npx vercel --prod --yes
  }

  if ($LASTEXITCODE -ne 0) { throw "Falha no deploy da Vercel CLI." }
}
finally {
  Pop-Location
}
