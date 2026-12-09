@echo off
title LIFE OS — Iniciando...
color 0A
cls

echo.
echo  ==========================================
echo   LIFE OS — Iniciando aplicacao
echo  ==========================================
echo.

cd /d "%~dp0.."

echo  [..] Verificando Docker...
docker ps >nul 2>&1
if errorlevel 1 (
    echo  [!!] Docker nao esta rodando!
    echo       Abra o Docker Desktop e aguarde inicializar.
    echo       Depois execute este arquivo novamente.
    pause
    exit /b 1
)
echo  [OK] Docker esta rodando

echo  [..] Iniciando containers...
docker compose up -d >nul 2>&1

if errorlevel 1 (
    echo  [!!] Erro ao iniciar. Execute INSTALAR.ps1 primeiro.
    pause
    exit /b 1
)

echo  [OK] Containers iniciados!
echo.
echo  [..] Aguardando aplicacao ficar pronta...
timeout /t 5 /nobreak >nul

:CHECK
curl -s -o nul -w "%%{http_code}" http://localhost:3000 2>nul | findstr "200 302" >nul
if errorlevel 1 (
    timeout /t 3 /nobreak >nul
    goto CHECK
)

echo  [OK] LIFE OS esta rodando!
echo.
echo  ==========================================
echo   Acesse: http://localhost:3000
echo   Login:  admin@lifeos.local
echo   Senha:  Admin@12345
echo  ==========================================
echo.

set /p OPEN="  Abrir no navegador? (s/n): "
if /i "%OPEN%"=="s" start http://localhost:3000

echo.
echo  Deixe esta janela aberta ou feche — o app continua rodando.
echo  Para parar: execute PARAR.bat
echo.
pause
