param(
  [Parameter(Mandatory = $true)]
  [string]$DockerHubUser,

  [Parameter(Mandatory = $false)]
  [string]$ImageName = "ecommerce-backend",

  [Parameter(Mandatory = $false)]
  [string]$Tag = "latest"
)

$ErrorActionPreference = "Stop"

function Assert-LastExitCode {
  param(
    [Parameter(Mandatory = $true)]
    [string]$StepName
  )

  if ($LASTEXITCODE -ne 0) {
    throw "${StepName} failed with exit code $LASTEXITCODE."
  }
}

Write-Host "[1/4] Building backend image..."
docker build -f backend/django_site/Dockerfile -t "${DockerHubUser}/${ImageName}:${Tag}" .
Assert-LastExitCode -StepName "Docker build"

Write-Host "[2/4] Logging into Docker Hub..."
docker login
Assert-LastExitCode -StepName "Docker login"

Write-Host "[3/4] Pushing image to Docker Hub..."
docker push "${DockerHubUser}/${ImageName}:${Tag}"
Assert-LastExitCode -StepName "Docker push"

Write-Host "[4/4] Done."
Write-Host "Image published: ${DockerHubUser}/${ImageName}:${Tag}"
Write-Host "Now create a Render Web Service from Existing Image using this tag."
