# Builds Prelegal and starts it in Docker (Windows).
# Usage: scripts\start.ps1 [-Port 8000]
# Reads OPENROUTER_API_KEY, which the AI assistant needs, from the .env file.
param([int]$Port = 8000)

docker build --tag prelegal (Join-Path $PSScriptRoot "..")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

docker rm --force prelegal > $null # replaces a previous run, if any
docker run --detach --rm --name prelegal --env-file (Join-Path $PSScriptRoot "..\.env") `
    --publish "${Port}:8000" prelegal > $null
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Prelegal is running at http://localhost:$Port"
