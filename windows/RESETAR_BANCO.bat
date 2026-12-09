@echo off
title LIFE OS — Resetar Banco
color 0E
cls

echo.
echo  ==========================================
echo   LIFE OS — Resetar banco de dados
echo  ==========================================
echo.
echo  ATENCAO: Isso apaga TODOS os dados!
echo.
set /p CONFIRM="  Tem certeza? Digite SIM para confirmar: "
if /i not "%CONFIRM%"=="SIM" (
    echo  Cancelado.
    pause
    exit /b 0
)

cd /d "%~dp0.."

echo.
echo  [..] Parando app...
docker compose stop app

echo  [..] Apagando volume do banco...
docker compose down -v

echo  [..] Reiniciando tudo...
docker compose up -d

echo.
echo  [OK] Banco resetado! Aguarde o app reiniciar e acesse:
echo       http://localhost:3000
echo.
pause
