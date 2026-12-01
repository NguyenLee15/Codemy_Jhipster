package com.codemy.course.module.shared.port.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Set;

/**
 * Thông tin tóm tắt gọn nhẹ của người dùng trả về giữa các module / từ dịch vụ UAA.
 */
@Getter
@AllArgsConstructor
public class UserBasicInfo {
    private final Long id;
    private final String login;
    private final String firstName;
    private final String lastName;
    private final String email;
    private final Set<String> authorities;
}
