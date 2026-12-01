# codemy_jhipster — Architecture

## Services Topology
- **`gateway` (`:8080`)**: JHipster API Gateway (Zuul + UAA), định tuyến `/services/uaa/**`, `/services/course/**`.
- **`uaa` (`:9999`)**: JHipster UAA Server, quản lý `User`, `Authority` (`ROLE_ADMIN`, `ROLE_LEARNER`), phát hành JWT RS256, và endpoint tra cứu `/api/users/by-id/{id}`, `/api/users/by-ids` (cap 100).
- **`course` (`:8081`)**: Microservice nghiệp vụ E-learning, tổ chức theo **Modular Monolith**.

## Course Service Modules (`com.codemy.course.module`)
| Module | Responsibility | Cross-module / Cross-service |
|---|---|---|
| `course` | `Category`, `Course`, `Section`, `Lesson`, `LessonResource`, `CoursePromotion` | Expose `CourseQueryPort` (read) & `CourseWritePort` (write) |
| `learning` | `Enrollment`, `LessonProgress`, `LessonNote` | Expose `EnrollmentQueryPort`; consume `CourseQueryPort`, `OrderPaidEvent` |
| `order` | `Order`, `OrderItem`, `Payment`, `PaymentWebhookVerifier`, `OrderExpirationScheduler` | Consume `CourseQueryPort`, `EnrollmentQueryPort`; emit `OrderPaidEvent` |
| `review` | `Review` | Consume `CourseQueryPort`, `EnrollmentQueryPort`, `UserDirectoryPort`; emit `ReviewChangedEvent` |
| `shared` | `UserDirectoryPort` (`UaaClient`), `DomainAlertException`, `OutboxEvent`, shared events | Kết nối `uaa` qua `@AuthorizedFeignClient(name = "uaa")` |

## Scale-out & Reliability
- **Stateless API**: JWT RS256 verify qua UAA public key; không giữ state nghiệp vụ trong RAM.
- **Scheduler**: mọi `@Scheduled` bắt buộc gắn `@SchedulerLock` (`shedlock` table).
- **Side-effect bền**: `OrderPaidEvent` / `ReviewChangedEvent` đi qua Transactional Outbox (`OutboxEvent` + `OutboxRelayScheduler`).
- **Webhook**: `/api/payments/callback` verify HMAC-SHA256 fail-closed (`X-Webhook-Signature`).
