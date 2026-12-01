# codemy_jhipster — Operations & Observability

## Correlation & Logging (`OBS-4`)
- `CorrelationIdFilter` (cả `course` và `uaa`) đọc hoặc sinh `X-Correlation-Id` vào SLF4J `MDC("correlationId")`.
- `CorrelationIdFeignInterceptor` tự động truyền `X-Correlation-Id` sang `uaa` khi gọi `UaaClient`.
- Outbox relay khôi phục `correlationId` vào `MDC` khi xử lý nền.

## Health & Thresholds (`OBS-5`)
| Tín hiệu (`/management/prometheus`) | Ngưỡng bất thường | Ảnh hưởng |
|---|---|---|
| `http_server_requests_seconds` (p95) | > 1s (GET) / > 2s (POST/PUT) trong 5 phút | API chậm, gateway timeout |
| `hikaricp_connections_pending` | > 0 liên tục 1 phút | Nghẽn DB connection pool |
| `codemy_payment_webhook_total{result="invalid_signature"}` | Tăng đột biến | Nghi ngờ giả mạo webhook hoặc lệch secret |
| `codemy_outbox_relay_total{result="dead"}` | > 0 | Event thất bại sau tối đa retry — cần kiểm tra DB `outbox_events` |

## Sau khi sửa thì kiểm gì
| Sửa vùng nào | Kiểm gì (`/management/prometheus` & log) |
|---|---|
| **Thanh toán / Webhook** | `codemy_payment_webhook_total{result="success"}` tăng; `codemy_outbox_relay_total{result="published"}` tăng; `codemy_enrollment_total{source="purchase"}` tăng; `invalid_signature` = 0 |
| **Outbox / Event** | `codemy_outbox_relay_total{result="published"}` tăng; `result="dead"` = 0; log relay có `MDC correlationId` khớp request gốc |
| **Hết hạn đơn hàng** | `codemy_order_expired_total` tăng theo số đơn `PENDING` quá hạn; log `ShedLock` chỉ lock và chạy trên 1 pod (`Locked 'cancelExpiredOrders'`) |
| **Gọi sang UAA (`UaaClient`)** | Header `X-Correlation-Id` được `CorrelationIdFeignInterceptor` truyền sang `uaa`, log cả 2 service chung `correlationId` |
