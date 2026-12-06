param([Parameter(Mandatory=$true)][string]$OutputFile)
$ErrorActionPreference = 'Stop'
if (-not $env:DB_HOST -or -not $env:DB_USER -or -not $env:DB_NAME -or (-not $env:MYSQL_PWD -and $env:DB_HOST -notin @('127.0.0.1','localhost','::1'))) { throw 'Set DB_HOST, DB_USER and DB_NAME; MYSQL_PWD is required for non-local hosts.' }
if (Test-Path -LiteralPath $OutputFile) { throw 'Output already exists.' }
& mysqldump --host=$env:DB_HOST --port=$(if ($env:DB_PORT) {$env:DB_PORT} else {'3306'}) --user=$env:DB_USER --single-transaction --routines --triggers --hex-blob --default-character-set=utf8mb4 --result-file=$OutputFile $env:DB_NAME
if ($LASTEXITCODE -ne 0) { throw 'Backup failed; inspect the output file before retrying.' }
