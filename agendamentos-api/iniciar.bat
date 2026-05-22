@echo off
echo.
echo =============================================
echo   Iniciando API de Agendamentos
echo =============================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERRO] Node.js nao encontrado!
    echo Execute primeiro o arquivo: instalar.bat
    pause
    exit /b 1
)

if not exist node_modules (
    echo [!] Dependencias nao instaladas. Executando npm install...
    npm install
)

if not exist .env (
    echo [!] Arquivo .env nao encontrado. Copiando do .env.example...
    copy .env.example .env
    echo [OK] Edite o arquivo .env com suas configuracoes antes de continuar.
    pause
)

echo [OK] Iniciando servidor...
echo.
node app.js
pause
