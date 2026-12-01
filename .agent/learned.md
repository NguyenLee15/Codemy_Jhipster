# codemy_jhipster — Learned: Gotchas & Known Debt

## Startup & Environment Gotchas
| Bẫy | Biểu hiện | Nguyên nhân & Cách xử lý |
|---|---|---|
| Chạy `course` trước khi `uaa` lên Eureka | `UaaSignatureVerifierClient: could not contact UAA to get public key` + `Unable to create an RSA verifier` | `course` fetch RSA public key từ `http://uaa/oauth/token_key` lúc boot. Khởi động đúng thứ tự: **JHipster Registry (`8761`) → `uaa` (`9999`) → `course` (`8081`)**. |
| `GatewayApp` lỗi `AlreadyBuiltException` | `BeanCreationException: springSecurityFilterChain ... This object has already been built` | `gateway` có 2 class cùng gắn `@EnableResourceServer` + `ResourceServerConfigurerAdapter` (`SecurityConfiguration` và `OAuth2AuthenticationConfiguration`). Nếu chạy backend/API qua `uaa` + `course` thì không cần bật `gateway`; muốn chạy `gateway` phải gộp về 1 `@EnableResourceServer`. |
| `LiquibaseConfiguration` chạy async | `WARN AsyncSpringLiquibase: Starting Liquibase asynchronously` | `course` đã chuyển sang `SpringLiquibaseUtil.createSpringLiquibase(...)` (đồng bộ) để đảm bảo DB ready trước khi nhận request. |
| `BlockingLoadBalancerClientRibbonWarnLogger` / `InstanceInfoReplicator` | Cảnh báo Ribbon maintenance & Eureka rate limiter khi dev boot | Đã set `ERROR` trong `course/src/main/resources/config/application-dev.yml`; không tắt `ribbon` để giữ tương thích JHipster 6.10.5. |

## Scale-out & Transaction Gotchas (Bài học từ `etask`)
- **Không `catch` lỗi DB trong `@Transactional` rồi coi như không có gì**: Hibernate đánh dấu TX `rollback-only` với hầu hết `PersistenceException` — caller commit vẫn dính `UnexpectedRollbackException`. Hàm đọc phụ được phép lỗi nhẹ phải chạy ở `@Transactional(propagation = Propagation.NOT_SUPPORTED)`.
- **Pagination trần**: `course` đã cấu hình `spring.data.web.pageable.max-page-size: 100` trong `application.yml`. Cấm expose `findAll()` không tham số ra ngoài service.
- **Side-effect bền**: Gửi event/mail/cross-module side-effect đi qua `OutboxEvent` + `OutboxRelayScheduler` (đã có `correlationId` MDC & ShedLock), không gọi trực tiếp bên trong TX chính nếu lỗi có thể làm rollback nghiệp vụ đã thành công.

## Known Debt
| Vấn đề | Vị trí | Hướng xử lý |
|---|---|---|
| Outbox chưa có job dọn dòng cũ | `OutboxRelayScheduler` (`outbox_events`) | Bổ sung retention job có `@SchedulerLock` xóa `PUBLISHED` > 7 ngày / `DEAD` > 30 ngày nếu dữ liệu tăng lớn. |
| `gateway` trùng `@EnableResourceServer` | `gateway/.../SecurityConfiguration.java`, `OAuth2AuthenticationConfiguration.java` | Gộp về 1 `ResourceServerConfigurerAdapter` nếu cần bật lại `gateway`. |
