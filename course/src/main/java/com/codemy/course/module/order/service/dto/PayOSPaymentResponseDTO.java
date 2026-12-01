package com.codemy.course.module.order.service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PayOSPaymentResponseDTO {

    private String orderCode;
    private String paymentUrl;
    private String qrCode;
    private BigDecimal amount;
    private String status;
    private String message;
}
