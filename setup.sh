#!/bin/bash
echo "================================================================="
echo " KHỞI TẠO DỰ ÁN GIA PHẢ VỚI DOCKER & DATABASE"
echo "================================================================="

# 1. Copy .env file if not exists
if [ ! -f "backend/.env" ]; then
    echo "[1/4] Đang copy backend/.env.example sang .env..."
    cp backend/.env.example backend/.env
    # Replace DB_PORT to 5445
    sed -i 's/DB_PORT=5432/DB_PORT=5445/g' backend/.env
    # Append DATABASE_URL
    echo "DATABASE_URL=postgresql://postgres:postgres@localhost:5445/giapha?schema=public" >> backend/.env
else
    echo "[1/4] File backend/.env đã tồn tại. Bỏ qua."
fi

# 2. Start PostgreSQL via Docker Compose
echo "[2/4] Đang khởi động PostgreSQL container qua Docker Compose..."
docker compose -f docker/docker-compose.yml up -d
if [ $? -ne 0 ]; then
    echo "[ERROR] Vui lòng mở Docker Desktop trước khi chạy file setup.sh này!"
    exit 1
fi

# 3. Install packages
echo "[3/4] Đang cài đặt các thư viện frontend (Vite) & backend (NestJS)..."
echo "--- Cài đặt Backend ---"
cd backend && npm install
echo "--- Cài đặt Frontend ---"
cd ../frontend && npm install
cd ..

# 4. Run Prisma database migration
echo "[4/4] Đang đồng bộ cơ sở dữ liệu (Prisma db push)..."
echo "Vui lòng chờ 5 giây để database khởi động hoàn toàn..."
sleep 5
cd backend && npx prisma db push
cd ..

echo "================================================================="
echo " CÀI ĐẶT THÀNH CÔNG!"
echo "================================================================="
echo " Để khởi chạy ứng dụng:"
echo " - Terminal 1 (Backend): cd backend && npm run dev"
echo " - Terminal 2 (Frontend): cd frontend && npm run dev"
echo "================================================================="
chmod +x setup.sh 2>/dev/null || true
