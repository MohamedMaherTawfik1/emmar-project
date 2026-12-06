param([Parameter(Mandatory=$true)][string]$InputFile, [Parameter(Mandatory=$true)][string]$ConfirmDatabase)
$ErrorActionPreference = 'Stop'
if (-not $env:DB_HOST -or -not $env:DB_USER -or -not $env:DB_NAME -or (-not $env:MYSQL_PWD -and $env:DB_HOST -notin @('127.0.0.1','localhost','::1'))) { throw 'Set DB_HOST, DB_USER and DB_NAME; MYSQL_PWD is required for non-local hosts.' }
if ($ConfirmDatabase -ne $env:DB_NAME) { throw 'ConfirmDatabase must match DB_NAME exactly.' }
if (-not (Test-Path -LiteralPath $InputFile -PathType Leaf)) { throw 'Backup file not found.' }
$port = if ($env:DB_PORT) {$env:DB_PORT} else {'3306'}
Get-Content -LiteralPath $InputFile -Raw | & mysql --host=$env:DB_HOST --port=$port --user=$env:DB_USER --default-character-set=utf8mb4 $env:DB_NAME
if ($LASTEXITCODE -ne 0) { throw 'Restore failed; the database may be partially restored.' }
