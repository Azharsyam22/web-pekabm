@echo off
setlocal
cd /d "%~dp0"

if exist "server\\tmp-*" (
  del /q "server\\tmp-*"
)

echo Cleanup selesai. Jika masih ada file tmp yang tidak terhapus, tutup proses backend/frontend lalu jalankan lagi script ini.
endlocal
