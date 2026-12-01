package com.codemy.course.module.order.service.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;

@Data
public class PayOSPaymentRequest {

    @NotBlank
    private String orderCode;
}
