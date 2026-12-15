#!/bin/bash
# Bấm đúp để tạo (nếu chưa có) và mở file .env.local, nơi dán key của app.
# File .env.local không bao giờ được lưu lên GitHub.
cd "$(dirname "$0")"
if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo "Đã tạo file .env.local từ file mẫu."
else
  echo "File .env.local đã có sẵn, mở ra để sửa."
fi
open -e .env.local
echo "Dán key vào sau dấu = trên từng dòng, bấm Cmd+S để lưu, rồi đóng cửa sổ."
