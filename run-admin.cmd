@echo off
setlocal
cd /d "%~dp0frontend"

set "NODEJS_DIR=%ProgramFiles%\nodejs"
if not exist "%NODEJS_DIR%\node.exe" set "NODEJS_DIR=%ProgramFiles(x86)%\nodejs"

if not exist "%NODEJS_DIR%\node.exe" (
  echo Node.js tidak ditemukan. Install Node.js LTS dulu, lalu jalankan ulang script ini.
  exit /b 1
)

set "PATH=%NODEJS_DIR%;%PATH%"
set "VITE_APP_VIEW=admin"
set "VITE_PUBLIC_APP_URL=http://localhost:5173/"
call "%NODEJS_DIR%\npm.cmd" run dev:admin

endlocal
