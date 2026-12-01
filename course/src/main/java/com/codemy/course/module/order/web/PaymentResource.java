package com.codemy.course.module.order.web;

import com.codemy.course.module.order.service.dto.PayOSPaymentRequest;
import com.codemy.course.module.order.service.dto.PayOSPaymentResponseDTO;
import com.codemy.course.module.order.service.dto.PaymentCallbackRequest;
import com.codemy.course.module.order.service.dto.PaymentDTO;
import com.codemy.course.module.order.usecase.CreatePayOSPaymentUseCase;
import com.codemy.course.module.order.usecase.HandlePayOSWebhookUseCase;
import com.codemy.course.module.order.usecase.HandlePaymentWebhookUseCase;
import com.codemy.course.module.order.usecase.ReconcilePayOSPaymentUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@Validated
public class PaymentResource {

    private final HandlePaymentWebhookUseCase handlePaymentWebhookUseCase;
    private final CreatePayOSPaymentUseCase createPayOSPaymentUseCase;
    private final HandlePayOSWebhookUseCase handlePayOSWebhookUseCase;
    private final ReconcilePayOSPaymentUseCase reconcilePayOSPaymentUseCase;

    @PostMapping("/callback")
    public ResponseEntity<PaymentDTO> handleCallback(
        @Valid @RequestBody PaymentCallbackRequest request,
        @RequestHeader(value = "X-Webhook-Signature", required = false) String signature
    ) {
        return ResponseEntity.ok(handlePaymentWebhookUseCase.execute(request, signature));
    }

    @PostMapping("/payos/create-url")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PayOSPaymentResponseDTO> createPayOSPaymentUrl(
        @Valid @RequestBody PayOSPaymentRequest request
    ) {
        return ResponseEntity.ok(createPayOSPaymentUseCase.execute(request.getOrderCode()));
    }

    @PostMapping("/payos-webhook")
    public ResponseEntity<Map<String, Object>> handlePayOSWebhook(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(handlePayOSWebhookUseCase.execute(payload));
    }

    @PostMapping("/payos/reconcile/{orderCode}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> reconcilePayOSPayment(@PathVariable @NotBlank String orderCode) {
        return ResponseEntity.ok(reconcilePayOSPaymentUseCase.execute(orderCode));
    }
}
