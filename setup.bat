@echo off
echo =================================================================
echo  KHOI TAO DU AN GIA PHA VOI DOCKER & DATABASE
echo =================================================================

REM 1. Copy .env file if not exists
if not exist "backend\.env" (
    echo [1/4] Dang copy backend\.env.example sang .env...
    copy "backend\.env.example" "backend\.env" >nul
    
    REM Replace DB_PORT to 5445
    powershell -Command "(gc backend\.env) -replace 'DB_PORT=5432', 'DB_PORT=5445' | Out-File -encoding ASCII backend\.env"
    
    REM Append DATABASE_URL to .env
    powershell -Command "Add-Content backend\.env 'DATABASE_URL=postgresql://postgres:postgres@localhost:5445/giapha?schema=public'"
) else (
    echo [1/4] File backend\.env da ton tai. Bo qua.
)

REM 2. Start PostgreSQL via Docker Compose
echo [2/4] Dang khoi dong PostgreSQL container qua Docker Compose...
docker compose -f docker/docker-compose.yml up -d
if %errorlevel% neq 0 (
    echo [ERROR] Vui long mo Docker Desktop truoc khi chay file setup.bat nay!
    pause
    exit /b %errorlevel%
)

REM 3. Install packages
echo [3/4] Dang cai dat cac thu vien frontend (Vite) & backend (NestJS)...
echo --- Cai dat Backend ---
cd backend
call npm install
echo --- Cai dat Frontend ---
cd ..\frontend
call npm install
cd ..

REM 4. Run Prisma database migration
echo [4/4] Dang dong bo cau truc co so du lieu (Prisma db push)...
echo Vui long cho 5 giay de database khoi dong hoan toan...
timeout /t 5 >nul
cd backend
call npx prisma db push
cd ..

echo =================================================================
echo  CAI DAT THANH CONG!
echo =================================================================
echo  De khoi chay ung dung:
echo  - Terminal 1 (Backend): cd backend ^&^& npm run dev
echo  - Mo terminal 2 (Frontend): cd frontend ^&^& npm run dev
echo =================================================================
pause
