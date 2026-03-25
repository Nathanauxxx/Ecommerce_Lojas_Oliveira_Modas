$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot

Push-Location $projectRoot
try {
  $env:BROWSER = "none"
  npm start
}
finally {
  Pop-Location
}
