# Codemy — Nền tảng Học tập Trực tuyến (E-Learning Microservices)

**Codemy** là hệ thống E-Learning theo kiến trúc **Microservices** (JHipster + Spring Cloud + Next.js App Router), hỗ trợ quản lý khóa học, giáo trình, tài liệu/ghi chú học tập, giỏ hàng & thanh toán tự động VietQR (PayOS), đánh giá khóa học và trang quản trị tập trung.

---

## 1. Kiến trúc hệ thống

| Thành phần | Công nghệ | Cổng mặc định | Vai trò |
|---|---|---|---|
| **JHipster Registry** | Eureka + Spring Cloud Config | `8761` | Service discovery & cấu hình tập trung |
| **Gateway** (`gateway/`) | Spring Cloud Zuul, OAuth2 Cookie Proxy | `8080` | API Gateway, quản lý phiên `HttpOnly` cookie, refresh token |
| **UAA** (`uaa/`) | Spring Security OAuth2 / JWT, JPA, Liquibase | `9999` | Xác thực, cấp JWT, quản lý tài khoản, phân quyền & Audit log |
| **Course** (`course/`) | Spring Boot 2.2.7, Modular Monolith (Clean Ports) | `8081` | Khóa học, giáo trình, học tập, đơn hàng/thanh toán, đánh giá |
| **Frontend** (`frontend/`) | Next.js 14.2 (App Router), TypeScript, Tailwind CSS v3 | `3000` | Giao diện Học viên, Công khai & Quản trị (`/admin`) |
| **Database** | MySQL (`uaa`, `course`, `gateway`) | `3307` (dev) | Lưu trữ dữ liệu & schema quản lý bằng Liquibase |

### Cấu trúc module bên trong `course/`
Tuân thủ ranh giới kiến trúc (được kiểm tra tự động qua `ArchTest`):
- `course`: Danh mục, Khóa học, Chương/Bài học, Tài liệu đính kèm (`LessonResource`), Chiến dịch khuyến mãi (`CoursePromotion`).
- `learning`: Ghi danh (`Enrollment`), Tiến độ học (`LessonProgress`), Ghi chú bài học (`LessonNote`).
- `order`: Tạo đơn hàng (`PENDING` / `PAID` / `CANCELLED` / `REFUNDED`), tích hợp Webhook thanh toán & tự động hủy đơn hết hạn.
- `review`: Đánh giá & nhận xét khóa học (chỉ học viên đã ghi danh), đồng bộ điểm trung bình qua domain event.
- `shared`: `DomainAlertException`, Transactional Outbox, Adapter gọi UAA (`UserDirectoryPort`), Correlation ID (`X-Correlation-Id`).

---

## 2. Tính năng chính

### Học viên & Công khai
- **Khám phá & Tìm kiếm khóa học (`/courses`)**: Tìm kiếm theo từ khóa, lọc theo danh mục (`id`/`slug`), cấp độ, miễn phí/có phí, sắp xếp và phân trang server-side.
- **Chi tiết khóa học (`/courses/[slug]`)**: Xem giáo trình, học thử bài `freePreview`, xem giá khuyến mãi & đánh giá.
- **Không gian học tập (`/learning/[slug]`)**: Trình phát video (MP4 / YouTube), lưu vị trí xem dở, đánh dấu hoàn thành bài học, tải **Tài liệu đính kèm** và tạo/sửa/xóa **Ghi chú cá nhân** theo từng bài.
- **Đơn hàng & Thanh toán (`/checkout/[orderCode]`, `/orders`)**: Thanh toán qua VietQR, theo dõi trạng thái đơn (`PAID`, `PENDING`, `CANCELLED`, `REFUNDED`) và hủy đơn đang `PENDING`.
- **Tài khoản (`/login`, `/forgot-password`, `/account/reset/finish`, `/profile`)**: Đăng ký, kích hoạt email, quên/đặt lại mật khẩu, đổi mật khẩu & cập nhật hồ sơ.

### Quản trị (`/admin`)
- **Khóa học & Giáo trình (`/admin/courses`, `/admin/courses/[id]/curriculum`)**: CRUD khóa học (`DRAFT`/`PUBLISHED`/`ARCHIVED`), quản lý Chương/Bài học, kéo-thả/sắp xếp thứ tự, quản lý Tài liệu đính kèm & Optimistic Locking (`@Version`).
- **Danh mục & Khuyến mãi (`/admin/categories`, `/admin/promotions`)**: CRUD danh mục, tạo/sửa/tạm dừng/kích hoạt/hủy chiến dịch giảm giá.
- **Đơn hàng, Người dùng & Nhật ký (`/admin/orders`, `/admin/users`, `/admin/audits`)**: Theo dõi đơn hàng, tạo/sửa/khóa/mở tài khoản, lọc người dùng theo vai trò và tra cứu Audit log UAA.

---

## 3. Yêu cầu môi trường

- **JDK**: Java 11
- **Node.js**: 18+ (khuyến nghị 20 LTS) & `npm`
- **Maven**: Dùng wrapper `./mvnw` (hoặc `mvn`)
- **Docker / MySQL**: MySQL chạy ở cổng `3307` (dev) và JHipster Registry ở `8761`

---

## 4. Hướng dẫn chạy local (Development)

### Bước 1: Khởi động hạ tầng (MySQL + JHipster Registry)
```bash
docker compose -f docker-compose.yml up -d
```
*(Đảm bảo MySQL sẵn sàng ở `localhost:3307` với 3 database `uaa`, `course`, `gateway` và JHipster Registry tại `http://localhost:8761`.)*

### Bước 2: Chạy các Backend Microservices
Mở 3 terminal riêng biệt:

```bash
# 1. UAA Service (port 9999)
cd uaa
./mvnw spring-boot:run

# 2. Course Service (port 8081)
cd course
./mvnw spring-boot:run

# 3. Gateway Service (port 8080)
cd gateway
./mvnw spring-boot:run
```

### Bước 3: Chạy Frontend (port 3000)
```bash
cd frontend
npm install
npm run dev
```
Truy cập ứng dụng tại `http://localhost:3000` (Gateway proxy tại `http://localhost:8080`).

---

## 5. Kiểm thử & Kiểm tra chất lượng

```bash
# Course service: Unit + Integration tests + ArchTest + Checkstyle
cd course && ./mvnw test checkstyle:check

# UAA service: Tests + ArchTest + Checkstyle
cd uaa && ./mvnw test checkstyle:check

# Gateway service: Tests + ArchTest + Checkstyle
cd gateway && ./mvnw test checkstyle:check

# Frontend: TypeScript + ESLint + Production Build
cd frontend
npx tsc --noEmit
npm run lint
BACKEND_URL=http://localhost:8080 npm run build
```

---

## 6. Quy chuẩn phát triển & Tài liệu nội bộ

Tài liệu kỹ thuật chi tiết của dự án được quản lý tập trung tại thư mục `.agent/`:
- `.agent/project.yml` — Stack, cổng dịch vụ và lệnh chạy/kiểm thử.
- `.agent/architecture.md` — Kiến trúc module, luồng thanh toán và thiết kế mở rộng.
- `.agent/conventions.md` — Quy ước phân tầng, `ArchTest` invariants và quy tắc Liquibase.
- `.agent/operations.md` — Correlation ID, metrics và ngưỡng health check.
