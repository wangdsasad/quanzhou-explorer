@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 18+ is required. & pause & exit /b 1)
node "v0.4\tools\duel-room.mjs" %*
if errorlevel 1 pause
