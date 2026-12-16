# codemy_jhipster — Conventions & Rules

## Module & Layer Rules (Enforced by `ArchTest`)
- `web/` (`*Resource`, `web/facade/`): chỉ nhận HTTP, validate input, kiểm `@PreAuthorize`, trả DTO. **Cấm** gọi `repository/` trực tiếp, **cấm** trả JPA Entity, **cấm** đặt `@Transactional` ở `web/`.
- `usecase/` & `service/`: chứa business logic & `@Transactional`. **Cấm** import `web.rest.errors.*` — dùng `DomainAlertException` (được `ExceptionTranslator` map sang Problem HTTP).
- `repository/`: chỉ query DB, **cấm** join Entity module khác, **cấm** expose `findAll()` không tham số (luôn nhận `Pageable`).
- `domain/`: pure JPA Entity, `@Enumerated(EnumType.STRING)`, `@Version` cho concurrent safety.
- `policy/`: authorization thuần, không inject `Repository`, không phụ thuộc HTTP context.
- **Cross-module boundary**:
  - Đồng bộ: gọi qua `port/` (tách riêng Port đọc `*QueryPort` ↔ Port ghi `*WritePort`), `adapter/` đặt ở module sở hữu dữ liệu.
  - Bất đồng bộ: qua `shared/event/` + Outbox (`REQUIRES_NEW` + idempotent ở listener).

## Liquibase Rules
- Mọi `changeSet` bắt buộc idempotent với `<preConditions onFail="MARK_RAN">`.
- Primary Key khai báo inline trong `<createTable>`.
- Không tạo `FOREIGN KEY` chéo sang `uaa` (`users`); chỉ lưu `user_id` (`bigint`).

## Verification & Review Gate
- **Bắt buộc sau khi sửa code phải review lại code** (`code-reviewer` / rà soát diff toàn bộ file đã sửa về correctness, security/BOLA, transaction, concurrency, N+1) trước khi báo hoàn tất hoặc commit/push.
- Nếu phát hiện và sửa thêm lỗi trong lúc review, phải chạy lại **cả review lẫn verification** trên phần vừa sửa.
- Lệnh kiểm chứng trước khi kết thúc thay đổi:
  - `course` / `uaa` / `gateway`: `./mvnw -q checkstyle:check` và `./mvnw -q test`
  - `frontend`: `npx tsc --noEmit`, `npm run lint`, `npm run build` (với `BACKEND_URL`)
