package com.codemy.course.module.order.service.dto;

import com.codemy.course.module.order.domain.enumeration.PaymentMethod;
import lombok.Data;

import javax.validation.constraints.DecimalMin;
import javax.validation.constraints.Digits;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import java.io.Serializable;
import java.math.BigDecimal;

@Data
public class PaymentCallbackRequest implements Serializable {
    private static final long serialVersionUID = 1L;

    @NotBlank
    @Size(max = 50)
    private String orderCode;

    @NotBlank
    @Size(max = 100)
    private String idempotencyKey;

    @NotBlank
    @Size(max = 100)
    private String transactionCode;

    @NotNull
    private PaymentMethod paymentMethod;

    @NotNull
    @DecimalMin("0.00")
    @Digits(integer = 13, fraction = 2)
    private BigDecimal amount;

    @Size(max = 10000)
    private String rawResponse;
}
