@echo off
title LIFE OS — Parando...
color 0C
cls

echo.
echo  ==========================================
echo   LIFE OS — Parando aplicacao
echo  ==========================================
echo.

cd /d "%~dp0.."

echo  [..] Parando containers...
docker compose down

echo.
echo  [OK] LIFE OS foi parado com sucesso.
echo.
pause
