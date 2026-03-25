param(
  [string]$HostName = "127.0.0.1",
  [int]$Port = 8000,
  [switch]$SkipMigrate
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $projectRoot "backend\\django_site"
$pythonBin = Join-Path $projectRoot ".venv\\Scripts\\python.exe"

if (!(Test-Path $pythonBin)) {
  $pythonBin = "python"
}

Push-Location $backendDir
try {
  if (-not $SkipMigrate) {
    & $pythonBin manage.py migrate --noinput
  }
  & $pythonBin manage.py runserver "$HostName`:$Port"
}
finally {
  Pop-Location
}
