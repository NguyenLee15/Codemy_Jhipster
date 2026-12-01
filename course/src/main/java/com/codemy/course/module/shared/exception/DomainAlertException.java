package com.codemy.course.module.shared.exception;

import lombok.Getter;

/**
 * Ngoại lệ domain/ứng dụng mang mã lỗi i18n mà không phụ thuộc vào tầng {@code web}.
 */
@Getter
public class DomainAlertException extends RuntimeException {

    private final String entityName;
    private final String errorKey;

    public DomainAlertException(String message, String entityName, String errorKey) {
        super(message);
        this.entityName = entityName;
        this.errorKey = errorKey;
    }

}
