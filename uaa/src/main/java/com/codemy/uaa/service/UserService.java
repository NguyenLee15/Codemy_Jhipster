package com.codemy.uaa.service;

import com.codemy.uaa.config.Constants;
import com.codemy.uaa.domain.Authority;
import com.codemy.uaa.domain.User;
import com.codemy.uaa.repository.AuthorityRepository;
import com.codemy.uaa.repository.UserRepository;
import com.codemy.uaa.security.AuthoritiesConstants;
import com.codemy.uaa.security.SecurityUtils;
import com.codemy.uaa.service.dto.UserDTO;

import io.github.jhipster.security.RandomUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.actuate.audit.AuditEvent;
import org.springframework.boot.actuate.audit.AuditEventRepository;
import org.springframework.cache.CacheManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Service quản lý người dùng.
 */
@Slf4j
@RequiredArgsConstructor
@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    private final AuthorityRepository authorityRepository;

    private final CacheManager cacheManager;

    private AuditEventRepository auditEventRepository;

    @Autowired(required = false)
    void setAuditEventRepository(AuditEventRepository auditEventRepository) {
        this.auditEventRepository = auditEventRepository;
    }

    public Optional<User> activateRegistration(String key) {
        log.debug("Activating user for activation key {}", key);
        return userRepository.findOneByActivationKey(key)
            .map(user -> {
                // Kích hoạt người dùng theo mã kích hoạt.
                user.setActivated(true);
                user.setActivationKey(null);
                this.clearUserCaches(user);
                log.debug("Activated user: {}", user);
                return user;
            });
    }

    public Optional<User> completePasswordReset(String newPassword, String key) {
        log.debug("Reset user password for reset key {}", key);
        return userRepository.findOneByResetKey(key)
            .filter(user -> user.getResetDate() != null && user.getResetDate().isAfter(Instant.now().minusSeconds(86400)))
            .map(user -> {
                user.setPassword(passwordEncoder.encode(newPassword));
                user.setResetKey(null);
                user.setResetDate(null);
                this.clearUserCaches(user);
                recordAudit(user.getLogin(), "PASSWORD_RESET", "Đặt lại mật khẩu thành công");
                return user;
            });
    }

    public Optional<User> requestPasswordReset(String mail) {
        return userRepository.findOneByEmailIgnoreCase(mail)
            .filter(User::getActivated)
            .map(user -> {
                user.setResetKey(RandomUtil.generateResetKey());
                user.setResetDate(Instant.now());
                this.clearUserCaches(user);
                return user;
            });
    }

    public User registerUser(UserDTO userDTO, String password) {
        userRepository.findOneByLogin(userDTO.getLogin().toLowerCase(Locale.ENGLISH)).ifPresent(existingUser -> {
            boolean removed = removeNonActivatedUser(existingUser);
            if (!removed) {
                throw new UsernameAlreadyUsedException();
            }
        });
        userRepository.findOneByEmailIgnoreCase(userDTO.getEmail()).ifPresent(existingUser -> {
            boolean removed = removeNonActivatedUser(existingUser);
            if (!removed) {
                throw new EmailAlreadyUsedException();
            }
        });
        User newUser = new User();
        String encryptedPassword = passwordEncoder.encode(password);
        newUser.setLogin(userDTO.getLogin().toLowerCase(Locale.ENGLISH));
        // Người dùng mới nhận mật khẩu được khởi tạo ban đầu
        newUser.setPassword(encryptedPassword);
        newUser.setFirstName(userDTO.getFirstName());
        newUser.setLastName(userDTO.getLastName());
        if (userDTO.getEmail() != null) {
            newUser.setEmail(userDTO.getEmail().toLowerCase(Locale.ENGLISH));
        }
        newUser.setImageUrl(userDTO.getImageUrl());
        newUser.setLangKey(userDTO.getLangKey());
        // Người dùng mới chưa được kích hoạt
        newUser.setActivated(false);
        // Người dùng mới nhận mã kích hoạt đăng ký
        newUser.setActivationKey(RandomUtil.generateActivationKey());
        Set<Authority> authorities = new HashSet<>();
        authorityRepository.findById(AuthoritiesConstants.USER).ifPresent(authorities::add);
        newUser.setAuthorities(authorities);
        userRepository.save(newUser);
        this.clearUserCaches(newUser);
        recordAudit(newUser.getLogin(), "USER_REGISTERED", "Đăng ký tài khoản mới: " + newUser.getEmail());
        log.debug("Registered user: {}", newUser);
        return newUser;
    }

    private boolean removeNonActivatedUser(User existingUser) {
        if (existingUser.getActivated()) {
             return false;
        }
        userRepository.delete(existingUser);
        userRepository.flush();
        this.clearUserCaches(existingUser);
        return true;
    }

    public User createUser(UserDTO userDTO) {
        User user = new User();
        applyBasicUserFields(user, userDTO);
        if (userDTO.getLangKey() == null) {
            user.setLangKey(Constants.DEFAULT_LANGUAGE); // ngôn ngữ mặc định
        } else {
            user.setLangKey(userDTO.getLangKey());
        }
        String encryptedPassword = passwordEncoder.encode(RandomUtil.generatePassword());
        user.setPassword(encryptedPassword);
        user.setResetKey(RandomUtil.generateResetKey());
        user.setResetDate(Instant.now());
        user.setActivated(true);
        if (userDTO.getAuthorities() != null) {
            Set<Authority> authorities = userDTO.getAuthorities().stream()
                .map(authorityRepository::findById)
                .filter(Optional::isPresent)
                .map(Optional::get)
                .collect(Collectors.toSet());
            user.setAuthorities(authorities);
        }
        userRepository.save(user);
        this.clearUserCaches(user);
        recordAudit(currentActorOr(user.getLogin()), "USER_CREATED", "Tạo tài khoản mới: " + user.getEmail());
        log.debug("Admin created user: {}", user);
        return user;
    }

    /**
     * Cập nhật toàn bộ thông tin cho một người dùng cụ thể và trả về người dùng đã chỉnh sửa.
     *
     * @param userDTO thông tin người dùng cần cập nhật.
     * @return người dùng đã được cập nhật.
     */
    public Optional<UserDTO> updateUser(UserDTO userDTO) {
        return Optional.of(userRepository
            .findById(userDTO.getId()))
            .filter(Optional::isPresent)
            .map(Optional::get)
            .map(user -> {
                this.clearUserCaches(user);
                applyBasicUserFields(user, userDTO);
                user.setActivated(userDTO.isActivated());
                user.setLangKey(userDTO.getLangKey());
                if (userDTO.getAuthorities() != null) {
                    Set<Authority> managedAuthorities = user.getAuthorities();
                    managedAuthorities.clear();
                    userDTO.getAuthorities().stream()
                        .map(authorityRepository::findById)
                        .filter(Optional::isPresent)
                        .map(Optional::get)
                        .forEach(managedAuthorities::add);
                }
                this.clearUserCaches(user);
                log.debug("Admin updated user: {}", user);
                return user;
            })
            .map(UserDTO::new);
    }

    private void applyBasicUserFields(User user, UserDTO userDTO) {
        user.setLogin(userDTO.getLogin().toLowerCase(Locale.ENGLISH));
        user.setFirstName(userDTO.getFirstName());
        user.setLastName(userDTO.getLastName());
        if (userDTO.getEmail() != null) {
            user.setEmail(userDTO.getEmail().toLowerCase(Locale.ENGLISH));
        }
        user.setImageUrl(userDTO.getImageUrl());
    }

    public void deleteUser(String login) {
        userRepository.findOneByLogin(login).ifPresent(user -> {
            ensureNotAdminOrSelf(
                user,
                "Không thể xóa tài khoản Quản trị viên",
                "Không thể tự xóa tài khoản của chính mình"
            );
            userRepository.delete(user);
            this.clearUserCaches(user);
            recordAudit(currentActorOr(login), "USER_DELETED", "Xóa tài khoản: " + user.getEmail());
            log.debug("Deleted User: {}", user);
        });
    }

    // Cập nhật trạng thái kích hoạt của tài khoản (chặn khóa tài khoản Admin hoặc chính mình)
    public Optional<UserDTO> updateUserStatus(Long id, boolean activated) {
        return userRepository.findById(id).map(user -> {
            ensureNotAdminOrSelf(
                user,
                "Không thể thay đổi trạng thái tài khoản Quản trị viên",
                "Không thể tự khóa tài khoản của chính mình"
            );
            this.clearUserCaches(user);
            user.setActivated(activated);
            userRepository.save(user);
            this.clearUserCaches(user);
            recordAudit(
                currentActorOr(user.getLogin()),
                "USER_STATUS_CHANGED",
                (activated ? "Mở khóa tài khoản: " : "Khóa tài khoản: ") + user.getEmail()
            );
            log.debug("Updated status for User {}: activated={}", user.getLogin(), activated);
            return new UserDTO(user);
        });
    }

    // Xóa tài khoản theo ID (chặn xóa tài khoản Admin hoặc chính mình)
    public boolean deleteUserById(Long id) {
        Optional<User> existing = userRepository.findById(id);
        if (existing.isEmpty()) {
            return false;
        }
        User user = existing.get();
        ensureNotAdminOrSelf(
            user,
            "Không thể xóa tài khoản Quản trị viên",
            "Không thể tự xóa tài khoản của chính mình"
        );
        userRepository.delete(user);
        this.clearUserCaches(user);
        recordAudit(currentActorOr(user.getLogin()), "USER_DELETED", "Xóa tài khoản: " + user.getEmail());
        log.debug("Deleted User by id: {}", id);
        return true;
    }

    private void ensureNotAdminOrSelf(User user, String adminMessage, String selfMessage) {
        boolean isAdmin = user.getAuthorities().stream()
            .anyMatch(auth -> AuthoritiesConstants.ADMIN.equals(auth.getName()));
        if (isAdmin) {
            throw new IllegalStateException(adminMessage);
        }
        String currentLogin = SecurityUtils.getCurrentUserLogin().orElse(null);
        if (currentLogin != null && currentLogin.equalsIgnoreCase(user.getLogin())) {
            throw new IllegalStateException(selfMessage);
        }
    }

    /**
     * Cập nhật thông tin cơ bản (họ, tên, email, ngôn ngữ) cho người dùng hiện tại.
     *
     * @param firstName tên của người dùng.
     * @param lastName  họ của người dùng.
     * @param email     địa chỉ email của người dùng.
     * @param langKey   mã ngôn ngữ.
     * @param imageUrl  URL ảnh đại diện của người dùng.
     */
    public void updateUser(String firstName, String lastName, String email, String langKey, String imageUrl) {
        SecurityUtils.getCurrentUserLogin()
            .flatMap(userRepository::findOneByLogin)
            .ifPresent(user -> {
                this.clearUserCaches(user);
                user.setFirstName(firstName);
                user.setLastName(lastName);
                if (email != null) {
                    user.setEmail(email.toLowerCase(Locale.ENGLISH));
                }
                user.setLangKey(langKey);
                user.setImageUrl(imageUrl);
                this.clearUserCaches(user);
                log.debug("Updated profile for user: {}", user);
            });
    }

    @Transactional
    public void changePassword(String currentClearTextPassword, String newPassword) {
        SecurityUtils.getCurrentUserLogin()
            .flatMap(userRepository::findOneByLogin)
            .ifPresent(user -> {
                String currentEncryptedPassword = user.getPassword();
                if (!passwordEncoder.matches(currentClearTextPassword, currentEncryptedPassword)) {
                    throw new InvalidPasswordException();
                }
                String encryptedPassword = passwordEncoder.encode(newPassword);
                user.setPassword(encryptedPassword);
                this.clearUserCaches(user);
                recordAudit(user.getLogin(), "PASSWORD_CHANGED", "Đổi mật khẩu tài khoản");
                log.debug("Changed password for User: {}", user);
            });
    }

    private String currentActorOr(String fallback) {
        return SecurityUtils.getCurrentUserLogin()
            .filter(login -> !Constants.ANONYMOUS_USER.equals(login))
            .orElse(fallback);
    }

    private void recordAudit(String principal, String eventType, String message) {
        if (auditEventRepository == null || principal == null || Constants.ANONYMOUS_USER.equals(principal)) {
            return;
        }
        Map<String, Object> data = new HashMap<>();
        data.put("message", message);
        auditEventRepository.add(new AuditEvent(principal, eventType, data));
    }

    @Transactional(readOnly = true)
    public Page<UserDTO> getAllManagedUsers(Pageable pageable) {
        return userRepository.findAllByLoginNot(pageable, Constants.ANONYMOUS_USER).map(UserDTO::new);
    }

    @Transactional(readOnly = true)
    public Page<UserDTO> getAllManagedUsers(Pageable pageable, String role) {
        if (role == null || role.trim().isEmpty()) {
            return getAllManagedUsers(pageable);
        }
        String normalized = role.trim().toUpperCase();
        String authorityName;
        if ("ADMIN".equals(normalized) || AuthoritiesConstants.ADMIN.equals(normalized)) {
            authorityName = AuthoritiesConstants.ADMIN;
        } else if ("LEARNER".equals(normalized) || "USER".equals(normalized) || AuthoritiesConstants.USER.equals(normalized)) {
            authorityName = AuthoritiesConstants.USER;
        } else {
            authorityName = normalized.startsWith("ROLE_") ? normalized : "ROLE_" + normalized;
        }
        return userRepository
            .findDistinctByLoginNotAndAuthorities_Name(pageable, Constants.ANONYMOUS_USER, authorityName)
            .map(UserDTO::new);
    }

    @Transactional(readOnly = true)
    public Optional<User> getUserWithAuthoritiesByLogin(String login) {
        return userRepository.findOneWithAuthoritiesByLogin(login);
    }

    @Transactional(readOnly = true)
    public Optional<User> getUserWithAuthoritiesById(Long id) {
        return userRepository.findOneWithAuthoritiesById(id);
    }

    @Transactional(readOnly = true)
    public List<UserDTO> getUsersByIds(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Collections.emptyList();
        }
        return userRepository.findAllWithAuthoritiesByIdIn(ids).stream()
            .map(UserDTO::new)
            .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Optional<User> getUserWithAuthorities() {
        return SecurityUtils.getCurrentUserLogin().flatMap(userRepository::findOneWithAuthoritiesByLogin);
    }

    /**
     * Người dùng chưa kích hoạt sẽ tự động bị xóa sau 3 ngày.
     * <p>
     * Tác vụ được lên lịch chạy hằng ngày vào 01:00 (sáng).
     */
    @Scheduled(cron = "0 0 1 * * ?")
    @net.javacrumbs.shedlock.spring.annotation.SchedulerLock(
        name = "removeNotActivatedUsers",
        lockAtMostFor = "PT10M",
        lockAtLeastFor = "PT30S"
    )
    public void removeNotActivatedUsers() {
        userRepository
            .findAllByActivatedIsFalseAndActivationKeyIsNotNullAndCreatedDateBefore(Instant.now().minus(3, ChronoUnit.DAYS))
            .forEach(user -> {
                log.debug("Deleting not activated user {}", user.getLogin());
                userRepository.delete(user);
                this.clearUserCaches(user);
            });
    }

    /**
     * Lấy danh sách tất cả quyền hạn.
     * @return danh sách tất cả quyền hạn.
     */
    @Transactional(readOnly = true)
    public List<String> getAuthorities() {
        return authorityRepository.findAll().stream().map(Authority::getName).collect(Collectors.toList());
    }

    private void clearUserCaches(User user) {
        Objects.requireNonNull(cacheManager.getCache(UserRepository.USERS_BY_LOGIN_CACHE)).evict(user.getLogin());
        if (user.getEmail() != null) {
            Objects.requireNonNull(cacheManager.getCache(UserRepository.USERS_BY_EMAIL_CACHE)).evict(user.getEmail());
        }
    }
}
