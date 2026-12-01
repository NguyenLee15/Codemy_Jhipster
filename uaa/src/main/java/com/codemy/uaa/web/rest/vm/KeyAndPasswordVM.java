package com.codemy.uaa.web.rest.vm;

import lombok.Getter;
import lombok.Setter;

/**
 * Đối tượng View Model lưu trữ mã đặt lại và mật khẩu của người dùng.
 */
@Getter
@Setter
public class KeyAndPasswordVM {

    private String key;

    private String newPassword;
}
