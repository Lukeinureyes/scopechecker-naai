#!/bin/bash
# Bấm đúp để chạy app Scope Checker trên máy Mac, rồi mở http://localhost:3000
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Máy chưa có Node.js. Hãy cài bản LTS ở trang nodejs.org, rồi bấm đúp lại file này."
  open "https://nodejs.org"
  read -p "Bấm Enter để đóng cửa sổ này..."
  exit 1
fi
echo "Đang cài các thành phần cần thiết (lần đầu mất vài phút)..."
npm install || { read -p "Cài bị lỗi. Chụp màn hình gửi Claude. Bấm Enter để đóng..."; exit 1; }
echo "Đang chạy app. Trình duyệt sẽ tự mở http://localhost:3000"
echo "Muốn tắt app: đóng cửa sổ này."
(sleep 8; open "http://localhost:3000") &
npm run dev
