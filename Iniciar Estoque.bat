@echo off
title Estoque
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta instalar o Node.js 24 ou mais novo: https://nodejs.org
  pause
  exit /b 1
)
if not exist node_modules call npm install
if not exist dist\index.html call npm run build
start "" http://localhost:5173
node --disable-warning=ExperimentalWarning server.mjs
echo.
echo O sistema parou. Feche esta janela e abra o Iniciar Estoque de novo.
pause
