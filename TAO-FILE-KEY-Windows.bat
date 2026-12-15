@echo off
chcp 65001 >nul
REM Bấm đúp để tạo (nếu chưa có) và mở file .env.local, nơi dán key của app.
REM File .env.local không bao giờ được lưu lên GitHub.
cd /d "%~dp0"
if not exist ".env.local" (
  copy ".env.example" ".env.local" >nul
  echo Đã tạo file .env.local từ file mẫu.
) else (
  echo File .env.local đã có sẵn, mở ra để sửa.
)
echo Dán key vào sau dấu = trên từng dòng, bấm Ctrl+S để lưu, rồi đóng Notepad.
notepad ".env.local"
