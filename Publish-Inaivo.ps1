param([string]$OutputPath = (Join-Path (Split-Path $PSScriptRoot -Parent) 'Inaivo-IIS-Publish'))
$ErrorActionPreference = 'Stop'
if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) { throw 'Install the .NET 10 SDK before publishing.' }
$project = Join-Path $PSScriptRoot 'PeoplePortal.csproj'
dotnet restore $project
if ($LASTEXITCODE -ne 0) { throw 'Restore failed.' }
dotnet build $project -c Release --no-restore
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
dotnet publish $project -c Release --no-build -o $OutputPath
if ($LASTEXITCODE -ne 0) { throw 'Publish failed.' }
Write-Host "Publish output: $OutputPath"
