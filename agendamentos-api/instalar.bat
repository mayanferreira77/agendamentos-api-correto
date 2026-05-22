@echo off
echo.
echo =============================================
echo   Instalador da API de Agendamentos
echo =============================================
echo.

:: Verifica se o Node.js ja esta instalado
where node >nul 2>&1
if %errorlevel% == 0 (
    echo [OK] Node.js encontrado:
    node --version
    goto instalar
)

echo [!] Node.js nao encontrado. Baixando instalador...
echo.

:: Baixa o instalador do Node.js LTS via PowerShell
powershell -Command "Invoke-WebRequest -Uri 'https://nodejs.org/dist/v20.14.0/node-v20.14.0-x64.msi' -OutFile '%TEMP%\nodejs-installer.msi'"

echo [>] Instalando Node.js... (pode demorar alguns minutos)
msiexec /i "%TEMP%\nodejs-installer.msi" /quiet /norestart

echo [OK] Node.js instalado! Reinicie este script se necessario.
echo.

:: Atualiza o PATH para esta sessao
set "PATH=%PATH%;C:\Program Files\nodejs"

:instalar
echo.
echo [>] Instalando dependencias do projeto...
cd /d "%~dp0"
npm install

echo.
echo [>] Configurando o arquivo .env...
if not exist .env (
    copy .env.example .env
    echo [OK] Arquivo .env criado a partir do .env.example
    echo [!] Edite o arquivo .env com suas configuracoes de e-mail e JWT.
) else (
    echo [OK] Arquivo .env ja existe. Nao foi sobrescrito.
)

echo.
echo =============================================
echo   Instalacao concluida!
echo =============================================
echo.
echo Para iniciar o servidor, execute:
echo   node app.js
echo.
echo Ou para desenvolvimento com auto-reload:
echo   node --watch app.js
echo.
pause
