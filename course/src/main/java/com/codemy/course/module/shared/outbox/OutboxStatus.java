package com.codemy.course.module.shared.outbox;

/**
 * Vòng đời gửi của sự kiện transactional outbox.
 */
public enum OutboxStatus {
    PENDING,
    PUBLISHED,
    DEAD
}
