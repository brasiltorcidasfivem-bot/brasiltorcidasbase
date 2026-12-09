# ============================================================
#  LIFE OS — Instalador Windows
#  Execute como Administrador: clique direito > "Executar com PowerShell"
# ============================================================
$ErrorActionPreference = "Stop"
$Host.UI.RawUI.WindowTitle = "LIFE OS — Instalador"

function Write-Title  { param($t) Write-Host "`n  $t" -ForegroundColor Cyan }
function Write-Ok     { param($t) Write-Host "  [OK] $t" -ForegroundColor Green }
function Write-Info   { param($t) Write-Host "  [..] $t" -ForegroundColor Yellow }
function Write-Fail   { param($t) Write-Host "  [!!] $t" -ForegroundColor Red }

Clear-Host
Write-Host ""
Write-Host "  ██╗     ██╗███████╗███████╗     ██████╗ ███████╗" -ForegroundColor Magenta
Write-Host "  ██║     ██║██╔════╝██╔════╝    ██╔═══██╗██╔════╝" -ForegroundColor Magenta
Write-Host "  ██║     ██║█████╗  █████╗      ██║   ██║███████╗" -ForegroundColor Magenta
Write-Host "  ██║     ██║██╔══╝  ██╔══╝      ██║   ██║╚════██║" -ForegroundColor Magenta
Write-Host "  ███████╗██║██║     ███████╗    ╚██████╔╝███████║" -ForegroundColor Magenta
Write-Host "  ╚══════╝╚═╝╚═╝     ╚══════╝     ╚═════╝ ╚══════╝" -ForegroundColor Magenta
Write-Host ""
Write-Host "  Instalador Windows v1.0" -ForegroundColor White
Write-Host "  ─────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host ""

# ── Passo 1: Verificar pasta do projeto ──────────────────
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectDir = Split-Path -Parent $scriptDir

if (-not (Test-Path "$projectDir\package.json")) {
    Write-Fail "Pasta do projeto não encontrada. Execute este script dentro da pasta 'windows' do projeto."
    Read-Host "Pressione Enter para sair"
    exit 1
}

Set-Location $projectDir

# ── Passo 2: Verificar Docker Desktop ────────────────────
Write-Title "Verificando Docker Desktop..."
$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if (-not $dockerCmd) {
    Write-Fail "Docker Desktop não encontrado!"
    Write-Host ""
    Write-Host "  1. Acesse: https://www.docker.com/products/docker-desktop/" -ForegroundColor White
    Write-Host "  2. Baixe e instale o Docker Desktop para Windows" -ForegroundColor White
    Write-Host "  3. Reinicie o computador" -ForegroundColor White
    Write-Host "  4. Execute este instalador novamente" -ForegroundColor White
    Write-Host ""
    $open = Read-Host "  Abrir o site do Docker agora? (s/n)"
    if ($open -eq "s") { Start-Process "https://www.docker.com/products/docker-desktop/" }
    Read-Host "Pressione Enter para sair"
    exit 1
}

try {
    $dockerVersion = docker --version 2>&1
    Write-Ok "Docker encontrado: $dockerVersion"
} catch {
    Write-Fail "Docker instalado mas não está rodando. Abra o Docker Desktop e tente novamente."
    Read-Host "Pressione Enter para sair"
    exit 1
}

# Verificar se Docker está rodando
$dockerRunning = docker ps 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Fail "Docker Desktop não está em execução. Abra-o pela bandeja do sistema e aguarde inicializar."
    Read-Host "Pressione Enter para sair"
    exit 1
}
Write-Ok "Docker está em execução"

# ── Passo 3: Verificar/criar .env ────────────────────────
Write-Title "Configurando ambiente..."

if (-not (Test-Path ".env")) {
    Write-Info "Criando arquivo .env..."

    # Gerar secret aleatório
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $secret = [Convert]::ToBase64String($bytes)

    # Senha do banco aleatória
    $dbBytes = New-Object byte[] 16
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($dbBytes)
    $dbPass = [Convert]::ToBase64String($dbBytes) -replace '[^a-zA-Z0-9]', '' | Select-String -Pattern '^(.{16})' | ForEach-Object { $_.Matches[0].Value }

    $envContent = @"
# Banco de dados (gerado automaticamente)
DATABASE_URL=postgresql://lifeos:${dbPass}@db:5432/lifeos
DB_PASSWORD=${dbPass}

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=${secret}

# Admin inicial (altere antes de usar em produção)
ADMIN_EMAIL=admin@lifeos.local
ADMIN_PASSWORD=Admin@12345
ADMIN_NAME=Administrador
"@
    $envContent | Out-File -FilePath ".env" -Encoding UTF8
    Write-Ok ".env criado com credenciais geradas automaticamente"
    Write-Host ""
    Write-Host "  Admin padrão criado:" -ForegroundColor White
    Write-Host "    Email:  admin@lifeos.local" -ForegroundColor Cyan
    Write-Host "    Senha:  Admin@12345" -ForegroundColor Cyan
    Write-Host ""
} else {
    Write-Ok ".env já existe — mantendo configuração atual"
}

# ── Passo 4: Build e iniciar containers ──────────────────
Write-Title "Iniciando LIFE OS (isso pode levar alguns minutos na primeira vez)..."
Write-Info "Construindo imagem Docker..."

docker compose down --remove-orphans 2>$null
docker compose build --no-cache 2>&1 | ForEach-Object {
    if ($_ -match "Step|Successfully|error" ) { Write-Host "  $_" -ForegroundColor DarkGray }
}

if ($LASTEXITCODE -ne 0) {
    Write-Fail "Erro ao construir a imagem. Verifique os logs acima."
    Read-Host "Pressione Enter para sair"
    exit 1
}

Write-Ok "Imagem construída com sucesso"
Write-Info "Iniciando containers..."

docker compose up -d 2>&1 | Out-Null

if ($LASTEXITCODE -ne 0) {
    Write-Fail "Erro ao iniciar containers."
    docker compose logs --tail=20
    Read-Host "Pressione Enter para sair"
    exit 1
}

# ── Passo 5: Aguardar app ficar pronto ───────────────────
Write-Title "Aguardando aplicação iniciar..."
$maxTries = 30
$try = 0
$ready = $false

while ($try -lt $maxTries -and -not $ready) {
    Start-Sleep -Seconds 3
    $try++
    Write-Host "  [$try/$maxTries] Verificando..." -ForegroundColor DarkGray
    try {
        $resp = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 5 -UseBasicParsing -ErrorAction SilentlyContinue
        if ($resp.StatusCode -eq 200 -or $resp.StatusCode -eq 302) {
            $ready = $true
        }
    } catch { }
}

Write-Host ""
if ($ready) {
    Write-Ok "LIFE OS está rodando!"
    Write-Host ""
    Write-Host "  ┌─────────────────────────────────────────────┐" -ForegroundColor Green
    Write-Host "  │                                             │" -ForegroundColor Green
    Write-Host "  │   ✓  http://localhost:3000                  │" -ForegroundColor Green
    Write-Host "  │                                             │" -ForegroundColor Green
    Write-Host "  │   Login:  admin@lifeos.local                │" -ForegroundColor Green
    Write-Host "  │   Senha:  Admin@12345                       │" -ForegroundColor Green
    Write-Host "  │                                             │" -ForegroundColor Green
    Write-Host "  └─────────────────────────────────────────────┘" -ForegroundColor Green
    Write-Host ""

    $open = Read-Host "  Abrir no navegador agora? (s/n)"
    if ($open -eq "s") { Start-Process "http://localhost:3000" }
} else {
    Write-Fail "App demorou para responder. Verifique os logs:"
    Write-Host "  docker compose logs app --tail=30" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "  Outros comandos úteis:" -ForegroundColor White
Write-Host "    Iniciar:  windows\INICIAR.bat" -ForegroundColor DarkGray
Write-Host "    Parar:    windows\PARAR.bat" -ForegroundColor DarkGray
Write-Host "    Logs:     docker compose logs -f app" -ForegroundColor DarkGray
Write-Host ""
Read-Host "Pressione Enter para sair"
