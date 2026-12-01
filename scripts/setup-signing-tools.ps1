$ErrorActionPreference = 'Stop'
$destRoot = Join-Path $env:LOCALAPPDATA 'AzureTrustedSigning'
New-Item -ItemType Directory -Force -Path $destRoot | Out-Null

Write-Host "1/2 Downloading Microsoft.Trusted.Signing.Client (Azure.CodeSigning.Dlib.dll)..." -ForegroundColor Cyan
$nupkgZip = Join-Path $env:TEMP 'Microsoft.Trusted.Signing.Client.zip'
Invoke-WebRequest -Uri 'https://www.nuget.org/api/v2/package/Microsoft.Trusted.Signing.Client' -OutFile $nupkgZip
Expand-Archive -Path $nupkgZip -DestinationPath $destRoot -Force
Remove-Item $nupkgZip -Force -ErrorAction SilentlyContinue

$dlib = Join-Path $destRoot 'bin\x64\Azure.CodeSigning.Dlib.dll'
if (Test-Path $dlib) {
  Write-Host "Installed Azure.CodeSigning.Dlib.dll -> $dlib" -ForegroundColor Green
} else {
  throw "Could not locate bin\x64\Azure.CodeSigning.Dlib.dll inside package."
}

Write-Host "2/2 Checking Azure CLI (az)..." -ForegroundColor Cyan
if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
  Write-Host "Installing Azure CLI via winget..." -ForegroundColor Yellow
  winget install --exact --id Microsoft.AzureCLI --accept-source-agreements --accept-package-agreements
} else {
  Write-Host "Azure CLI already installed." -ForegroundColor Green
}

Write-Host "`nReady! Run 'az login', fill in .env.signing, and run 'npm run dist'." -ForegroundColor Green
