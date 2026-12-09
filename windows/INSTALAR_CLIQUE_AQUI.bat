@echo off
title LIFE OS — Instalador
cls

echo.
echo  Iniciando instalador do LIFE OS...
echo.

REM Verificar se está rodando como Admin
net session >nul 2>&1
if errorlevel 1 (
    echo  Solicitando permissao de Administrador...
    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

cd /d "%~dp0"

REM Liberar execucao de scripts PowerShell para este processo
powershell -ExecutionPolicy Bypass -File "%~dp0INSTALAR.ps1"

pause
