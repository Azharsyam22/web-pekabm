@echo off
setlocal
cd /d "%~dp0frontend"

if not exist ".env" (
  copy /y ".env.example" ".env" >nul
)

set "NODEJS_DIR=%ProgramFiles%\nodejs"
if not exist "%NODEJS_DIR%\node.exe" set "NODEJS_DIR=%ProgramFiles(x86)%\nodejs"

if not exist "%NODEJS_DIR%\node.exe" (
  echo Node.js tidak ditemukan. Install Node.js LTS dulu, lalu jalankan ulang script ini.
  exit /b 1
)

set "PATH=%NODEJS_DIR%;%PATH%"
call "%NODEJS_DIR%\npm.cmd" install

endlocal
