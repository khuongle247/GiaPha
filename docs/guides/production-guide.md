# 🚀 Hướng Dẫn Vận Hành Hệ Thống Sản Xuất (Enterprise Production & Monitoring Guide)

Tài liệu này hướng dẫn cách cấu hình Giám sát (Monitoring), Sao lưu (Backup), Khôi phục (Disaster Recovery), và Triển khai (Deployment) cho hệ thống phả hệ.

---

## 1. Giám Sát Hệ Thống (Monitoring & Observability Integration Points)

### 1.1 Sentry (Error Tracking)
Để tích hợp Sentry nhằm theo dõi lỗi thời gian thực:
1.  **Backend (NestJS)**:
    *   Cài đặt: `npm install @sentry/nestjs`
    *   Cấu hình trong `main.ts`:
        ```typescript
        import * as Sentry from '@sentry/nestjs';
        Sentry.init({
          dsn: process.env.SENTRY_BACKEND_DSN,
          tracesSampleRate: 1.0,
        });
        ```
2.  **Frontend (React)**:
    *   Cài đặt: `npm install @sentry/react`
    *   Cấu hình trong `main.tsx`:
        ```typescript
        import * as Sentry from "@sentry/react";
        Sentry.init({
          dsn: "YOUR_FRONTEND_DSN",
          integrations: [Sentry.browserTracingIntegration()],
          tracesSampleRate: 1.0,
        });
        ```

### 1.2 Winston / Pino (Enterprise Logging)
Để thay thế NestJS Logger mặc định bằng Winston để xuất log dạng JSON có cấu trúc (cho ELK Stack hoặc Grafana Loki):
*   Cài đặt: `npm install nest-winston winston winston-daily-rotate-file`
*   Đăng ký Winston Logger trong `main.ts`:
    ```typescript
    import { WinstonModule } from 'nest-winston';
    import * as winston from 'winston';
    
    const app = await NestFactory.create(AppModule, {
      logger: WinstonModule.createLogger({
        transports: [
          new winston.transports.Console({
            format: winston.format.combine(
              winston.format.timestamp(),
              winston.format.json()
            ),
          }),
        ],
      }),
    });
    ```

### 1.3 Prometheus & Grafana (Metrics)
Để thu thập chỉ số hiệu năng CPU, Memory, Request Rate:
*   Cài đặt: `npm install @willsoto/nestjs-prometheus prom-client`
*   Đăng ký module metrics trong `app.module.ts`:
    ```typescript
    import { PrometheusModule } from '@willsoto/nestjs-prometheus';
    @Module({
      imports: [PrometheusModule.register()],
    })
    export class AppModule {}
    ```
    *   Endpoint chỉ số metrics: `/metrics` phục vụ Prometheus thu thập (scrape).

---

## 2. Chiến Lược Sao Lưu & Phục Hồi (Backup & Disaster Recovery)

### 2.1 Tập Lệnh Sao Lưu Tự Động (Automatic pg_dump Script)
Tạo file script chạy định kỳ (Cronjob hàng ngày lúc 2h sáng) trên máy chủ CSDL:
```bash
#!/bin/bash
# Cấu hình
BACKUP_DIR="/var/backups/giapha"
DB_NAME="giapha"
DB_USER="postgres"
DATE=$(date +%Y-%m-%d_%H-%M-%S)

# Tạo thư mục nếu chưa có
mkdir -p $BACKUP_DIR

# Xuất file backup dạng nén gzip
pg_dump -U $DB_USER -h localhost -d $DB_NAME | gzip > $BACKUP_DIR/giapha_backup_$DATE.sql.gz

# Tự động xóa các file backup cũ hơn 30 ngày để tiết kiệm đĩa cứng
find $BACKUP_DIR -type f -name "*.sql.gz" -mtime +30 -delete
```

### 2.2 Quy Trình Phục Hồi Dữ Liệu (Recovery Instructions)
Khi xảy ra sự cố dữ liệu, thực hiện giải nén và nạp lại dữ liệu:
```bash
# 1. Giải nén file backup
gunzip giapha_backup_YYYY-MM-DD_HH-MM-SS.sql.gz

# 2. Phục hồi vào database sạch
psql -U postgres -h localhost -d giapha -f giapha_backup_YYYY-MM-DD_HH-MM-SS.sql
```

### 2.3 Rollback Migration (Quay lui phiên bản cấu trúc CSDL)
Nếu chạy di chuyển dữ liệu Prisma bị lỗi, quay lui lại bước di chuyển trước:
```bash
# Quay lui cấu trúc Prisma về trạng thái sạch gần nhất
npx prisma migrate resolve --rolled-back "MIGRATION_NAME"
```

---

## 3. Triển Khai Sản Xuất (Production Deployment via Docker)

### 3.1 Backend Dockerfile (`backend/Dockerfile`)
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/prisma ./prisma
EXPOSE 4000
CMD ["node", "dist/main.js"]
```

### 3.2 Docker Compose Triển Khai Nhanh (`docker-compose.prod.yml`)
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:18-alpine
    container_name: giapha-postgres-prod
    ports:
      - "5445:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: YOUR_SECURE_PASSWORD
      POSTGRES_DB: giapha
    volumes:
      - pgdata:/var/lib/postgresql/data
    restart: always

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: giapha-backend-prod
    ports:
      - "4000:4000"
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://postgres:YOUR_SECURE_PASSWORD@postgres:5432/giapha?schema=public
      JWT_SECRET: YOUR_PRODUCTION_JWT_SECRET
      FRONTEND_URL: http://localhost:3000
    depends_on:
      - postgres
    restart: always

volumes:
  pgdata:
```
