@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is required. & pause & exit /b 1)
powershell.exe -NoProfile -NonInteractive -Command "try { $r = Invoke-WebRequest 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 2; if ($r.Content.Contains('i-bike') -and $r.Content.Contains('i-mail')) {exit 0} } catch {}; exit 1"
if not errorlevel 1 (
    start "" "http://127.0.0.1:5173/"
    exit /b 0
)
if not exist "node_modules\.bin\vite.cmd" (
    call npm ci
    if errorlevel 1 (pause & exit /b 1)
)
call npm run dev -- --port 5173 --open
if errorlevel 1 pause
