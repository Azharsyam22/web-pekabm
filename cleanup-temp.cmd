@echo off
setlocal
cd /d "%~dp0"

if exist "backend\\tmp-*" (
  del /q "backend\\tmp-*"
)

echo Cleanup selesai. Jika masih ada file tmp yang tidak terhapus, tutup proses backend/frontend lalu jalankan lagi script ini.
endlocal
