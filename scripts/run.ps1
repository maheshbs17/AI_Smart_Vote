param(
    [ValidateSet("all", "frontend", "backend")]
    [string]$Component = "all"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

if ($Component -in @("all", "backend")) {
    Start-Process -FilePath "powershell.exe" -ArgumentList @(
        "-NoExit",
        "-Command",
        "Set-Location '$root'; `$env:PYTHONPATH='backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000"
    ) | Out-Null
}

if ($Component -in @("all", "frontend")) {
    Start-Process -FilePath "powershell.exe" -ArgumentList @(
        "-NoExit",
        "-Command",
        "Set-Location '$root'; npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173"
    ) | Out-Null
}
