package com.codemy.course.module.order.service.dto;

import com.codemy.course.module.order.domain.enumeration.PaymentMethod;
import com.codemy.course.module.order.domain.enumeration.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;

@Getter
@AllArgsConstructor
public class PaymentDTO implements Serializable {
    private final Long id;
    private final String orderCode;
    private final PaymentMethod paymentMethod;
    private final String transactionCode;
    private final String idempotencyKey;
    private final BigDecimal amount;
    private final PaymentStatus status;
    private final Instant paidAt;
}
