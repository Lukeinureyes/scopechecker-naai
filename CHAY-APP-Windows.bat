@echo off
chcp 65001 >nul
REM Bấm đúp để chạy app Scope Checker trên Windows, rồi mở http://localhost:3000
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Máy chưa có Node.js. Hãy cài bản LTS ở trang nodejs.org, rồi bấm đúp lại file này.
  start "" "https://nodejs.org"
  pause
  exit /b 1
)
echo Đang cài các thành phần cần thiết (lần đầu mất vài phút)...
call npm install
if errorlevel 1 (
  echo Cài bị lỗi. Chụp màn hình gửi Claude.
  pause
  exit /b 1
)
echo Đang chạy app. Trình duyệt sẽ tự mở http://localhost:3000
echo Muốn tắt app: đóng cửa sổ này.
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000"
call npm run dev
pause
