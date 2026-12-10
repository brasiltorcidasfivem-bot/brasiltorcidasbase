@echo off
title Creator Tools
echo.
echo  ============================================
echo   CREATOR TOOLS - Abrindo no navegador...
echo  ============================================
echo.

set "SCRIPT_DIR=%~dp0"
set "HTML_FILE=%SCRIPT_DIR%CREATOR_TOOLS.html"

if not exist "%HTML_FILE%" (
    echo  ERRO: Arquivo CREATOR_TOOLS.html nao encontrado!
    echo  Certifique-se de que este .bat esta na mesma pasta do .html
    pause
    exit /b 1
)

echo  Abrindo: %HTML_FILE%
echo.
start "" "%HTML_FILE%"

timeout /t 2 /nobreak >nul
echo  Pronto! Se nao abriu automaticamente, abra manualmente o arquivo:
echo  %HTML_FILE%
echo.
