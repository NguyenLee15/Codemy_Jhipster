package com.codemy.uaa.web.rest.vm;

import lombok.Getter;
import lombok.Setter;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

/**
 * Đối tượng View Model lưu trữ mã đặt lại và mật khẩu của người dùng.
 */
@Getter
@Setter
public class KeyAndPasswordVM {

    @NotBlank
    private String key;

    @NotBlank
    @Size(min = ManagedUserVM.PASSWORD_MIN_LENGTH, max = ManagedUserVM.PASSWORD_MAX_LENGTH)
    private String newPassword;
}
