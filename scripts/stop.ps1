# Stops Prelegal (Windows). Its temporary database goes with the container.
docker stop prelegal > $null
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Prelegal is stopped."
