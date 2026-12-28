@echo off
cd /d "%~dp0"
echo ======================================
echo DuoCode v1.3 - iniciar aplicacao local
echo Criadores: Helton Gustavo e Osvaldo Da Cruz
echo ======================================
if not exist "node_modules\vite\bin\vite.js" (
  echo ERRO: Dependencias nao encontradas nesta copia.
  echo Liga a Internet e executa: npm install
  pause
  exit /b 1
)
node "node_modules\vite\bin\vite.js" --host 127.0.0.1
pause
