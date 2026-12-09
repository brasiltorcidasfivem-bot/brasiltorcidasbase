@echo off
title LIFE OS — Logs ao vivo
cd /d "%~dp0.."
echo.
echo  Mostrando logs ao vivo (Ctrl+C para sair)...
echo.
docker compose logs -f app
pause
