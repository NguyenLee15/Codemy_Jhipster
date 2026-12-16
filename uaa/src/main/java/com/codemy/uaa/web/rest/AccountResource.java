package com.codemy.uaa.web.rest;

import com.codemy.uaa.domain.User;
import com.codemy.uaa.repository.UserRepository;
import com.codemy.uaa.security.SecurityUtils;
import com.codemy.uaa.service.MailService;
import com.codemy.uaa.service.UserService;
import com.codemy.uaa.service.dto.PasswordChangeDTO;
import com.codemy.uaa.service.dto.UserDTO;
import com.codemy.uaa.web.rest.errors.EmailAlreadyUsedException;
import com.codemy.uaa.web.rest.errors.InvalidPasswordException;
import com.codemy.uaa.web.rest.errors.LoginAlreadyUsedException;
import com.codemy.uaa.web.rest.vm.KeyAndPasswordVM;
import com.codemy.uaa.web.rest.vm.ManagedUserVM;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import javax.servlet.http.HttpServletRequest;
import javax.validation.Valid;
import java.util.Optional;

/**
 * REST controller quản lý tài khoản của người dùng hiện tại.
 */
@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api")
public class AccountResource {

    private static class AccountResourceException extends RuntimeException {
        private AccountResourceException(String message) {
            super(message);
        }
    }

    private final UserRepository userRepository;

    private final UserService userService;

    private final MailService mailService;

    /**
     * {@code POST  /register} : đăng ký người dùng.
     *
     * @param managedUserVM View Model của người dùng được quản lý.
     * @throws InvalidPasswordException {@code 400 (Bad Request)} nếu mật khẩu không hợp lệ.
     * @throws EmailAlreadyUsedException {@code 400 (Bad Request)} nếu email đã được sử dụng.
     * @throws LoginAlreadyUsedException {@code 400 (Bad Request)} nếu tên đăng nhập đã được sử dụng.
     */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public void registerAccount(@Valid @RequestBody ManagedUserVM managedUserVM) {
        validatePassword(managedUserVM.getPassword());
        User user = userService.registerUser(managedUserVM, managedUserVM.getPassword());
        mailService.sendActivationEmail(user);
    }

    /**
     * {@code GET  /activate} : kích hoạt người dùng đã đăng ký.
     *
     * @param key mã kích hoạt.
     * @throws RuntimeException {@code 500 (Internal Server Error)} nếu không thể kích hoạt người dùng.
     */
    @GetMapping("/activate")
    public void activateAccount(@RequestParam(value = "key") String key) {
        Optional<User> user = userService.activateRegistration(key);
        if (user.isEmpty()) {
            throw new AccountResourceException("No user was found for this activation key");
        }
    }

    /**
     * {@code GET  /authenticate} : kiểm tra người dùng đã xác thực chưa và trả về tên đăng nhập.
     *
     * @param request HTTP request.
     * @return tên đăng nhập nếu người dùng đã xác thực.
     */
    @GetMapping("/authenticate")
    public String isAuthenticated(HttpServletRequest request) {
        log.debug("REST request to check if the current user is authenticated");
        return request.getRemoteUser();
    }

    /**
     * {@code GET  /account} : lấy thông tin người dùng hiện tại.
     *
     * @return người dùng hiện tại.
     * @throws RuntimeException {@code 500 (Internal Server Error)} nếu không thể trả về người dùng.
     */
    @GetMapping("/account")
    public UserDTO getAccount() {
        return userService.getUserWithAuthorities()
            .map(UserDTO::new)
            .orElseThrow(() -> new AccountResourceException("User could not be found"));
    }

    /**
     * {@code POST  /account} : cập nhật thông tin người dùng hiện tại.
     *
     * @param userDTO thông tin người dùng hiện tại.
     * @throws EmailAlreadyUsedException {@code 400 (Bad Request)} nếu email đã được sử dụng.
     * @throws RuntimeException {@code 500 (Internal Server Error)} nếu không tìm thấy tên đăng nhập của người dùng.
     */
    @PostMapping("/account")
    public void saveAccount(@Valid @RequestBody UserDTO userDTO) {
        String userLogin = SecurityUtils.getCurrentUserLogin().orElseThrow(() -> new AccountResourceException("Current user login not found"));
        Optional<User> existingUser = userRepository.findOneByEmailIgnoreCase(userDTO.getEmail());
        if (existingUser.isPresent() && (!existingUser.get().getLogin().equalsIgnoreCase(userLogin))) {
            throw new EmailAlreadyUsedException();
        }
        Optional<User> user = userRepository.findOneByLogin(userLogin);
        if (user.isEmpty()) {
            throw new AccountResourceException("User could not be found");
        }
        userService.updateUser(userDTO.getFirstName(), userDTO.getLastName(), userDTO.getEmail(),
            userDTO.getLangKey(), userDTO.getImageUrl());
    }

    /**
     * {@code POST  /account/change-password} : thay đổi mật khẩu của người dùng hiện tại.
     *
     * @param passwordChangeDto mật khẩu hiện tại và mật khẩu mới.
     * @throws InvalidPasswordException {@code 400 (Bad Request)} nếu mật khẩu mới không hợp lệ.
     */
    @PostMapping(path = "/account/change-password")
    public void changePassword(@Valid @RequestBody PasswordChangeDTO passwordChangeDto) {
        validatePassword(passwordChangeDto.getNewPassword());
        userService.changePassword(passwordChangeDto.getCurrentPassword(), passwordChangeDto.getNewPassword());
    }

    /**
     * {@code POST   /account/reset-password/init} : Gửi email đặt lại mật khẩu cho người dùng.
     *
     * @param mail địa chỉ email của người dùng.
     */
    @PostMapping(path = "/account/reset-password/init")
    public void requestPasswordReset(@RequestBody String mail) {
        Optional<User> user = userService.requestPasswordReset(mail);
        if (user.isPresent()) {
            mailService.sendPasswordResetMail(user.get());
        } else {
            // Giả vờ yêu cầu thành công để tránh lộ thông tin email nào thực sự tồn tại
            // nhưng vẫn ghi log về một lượt thử không hợp lệ
            log.warn("Password reset requested for non existing mail");
        }
    }

    /**
     * {@code POST   /account/reset-password/finish} : Hoàn tất đặt lại mật khẩu cho người dùng.
     *
     * @param keyAndPassword mã đặt lại đã sinh và mật khẩu mới.
     * @throws InvalidPasswordException {@code 400 (Bad Request)} nếu mật khẩu không hợp lệ.
     * @throws RuntimeException {@code 500 (Internal Server Error)} nếu không thể đặt lại mật khẩu.
     */
    @PostMapping(path = "/account/reset-password/finish")
    public void finishPasswordReset(@Valid @RequestBody KeyAndPasswordVM keyAndPassword) {
        validatePassword(keyAndPassword.getNewPassword());
        Optional<User> user =
            userService.completePasswordReset(keyAndPassword.getNewPassword(), keyAndPassword.getKey());

        if (user.isEmpty()) {
            throw new AccountResourceException("No user was found for this reset key");
        }
    }

    private static void validatePassword(String password) {
        if (StringUtils.isEmpty(password)
            || password.length() < ManagedUserVM.PASSWORD_MIN_LENGTH
            || password.length() > ManagedUserVM.PASSWORD_MAX_LENGTH) {
            throw new InvalidPasswordException();
        }
    }
}
