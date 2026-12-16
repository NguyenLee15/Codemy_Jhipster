package com.codemy.uaa.web.rest;

import com.codemy.uaa.config.Constants;
import com.codemy.uaa.domain.User;
import com.codemy.uaa.repository.UserRepository;
import com.codemy.uaa.security.AuthoritiesConstants;
import com.codemy.uaa.service.MailService;
import org.springframework.data.domain.Sort;
import com.codemy.uaa.service.UserService;
import com.codemy.uaa.service.dto.UserDTO;
import com.codemy.uaa.web.rest.errors.BadRequestAlertException;
import com.codemy.uaa.web.rest.errors.EmailAlreadyUsedException;
import com.codemy.uaa.web.rest.errors.LoginAlreadyUsedException;

import io.github.jhipster.web.util.HeaderUtil;
import io.github.jhipster.web.util.PaginationUtil;
import io.github.jhipster.web.util.ResponseUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import javax.validation.Valid;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * REST controller quản lý người dùng.
 * <p>
 * Lớp này truy cập thực thể {@link User} và cần tải tập quyền hạn của người dùng.
 * <p>
 * Với trường hợp thông thường, nên dùng quan hệ eager giữa User và Authority và gửi toàn bộ về phía client:
 * khi đó sẽ không cần View Model và DTO, ít code hơn, và dùng outer-join giúp tối ưu hiệu năng.
 * <p>
 * Chúng ta dùng View Model và DTO vì 3 lý do:
 * <ul>
 * <li>Muốn giữ quan hệ lazy giữa user và authority vì nhiều nơi sẽ liên kết với user nhưng không muốn
 * lúc nào cũng tải authority một cách dư thừa (vì hiệu năng). Đây là mục tiêu số 1: không làm ảnh hưởng
 * ứng dụng của người dùng bởi trường hợp sử dụng này.</li>
 * <li>Không dùng outer join sẽ gây ra n+1 truy vấn tới cơ sở dữ liệu. Đây không phải vấn đề lớn vì mặc định
 * đã có second-level cache. Nghĩa là ở lần gọi HTTP đầu tiên sẽ phát sinh n+1 truy vấn, nhưng sau đó toàn bộ
 * authority được lấy từ cache nên thực tế hiệu quả hơn outer join (vốn tải rất nhiều dữ liệu từ CSDL ở mỗi HTTP call).</li>
 * <li>Vì lớp này quản lý người dùng nên vì lý do bảo mật, cần có thêm tầng DTO.</li>
 * </ul>
 * <p>
 * Một lựa chọn khác là dùng JPA entity graph riêng để xử lý trường hợp này.
 */
@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/api")
public class UserResource {
    private static final List<String> ALLOWED_ORDERED_PROPERTIES = List.of("id", "login", "firstName", "lastName", "email", "activated", "langKey");

    @Value("${jhipster.clientApp.name:uaaApp}")
    private String applicationName;

    private final UserService userService;

    private final UserRepository userRepository;

    private final MailService mailService;

    /**
     * {@code POST  /users} : Tạo mới người dùng.
     * <p>
     * Tạo người dùng mới nếu tên đăng nhập và email chưa được sử dụng, đồng thời gửi
     * email kèm liên kết kích hoạt.
     * Người dùng cần được kích hoạt khi tạo mới.
     *
     * @param userDTO thông tin người dùng cần tạo.
     * @return {@link ResponseEntity} với trạng thái {@code 201 (Created)} và body chứa người dùng mới, hoặc trạng thái {@code 400 (Bad Request)} nếu tên đăng nhập hoặc email đã được sử dụng.
     * @throws URISyntaxException nếu cú pháp Location URI không hợp lệ.
     * @throws BadRequestAlertException {@code 400 (Bad Request)} nếu tên đăng nhập hoặc email đã được sử dụng.
     */
    @PostMapping("/users")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<UserDTO> createUser(@Valid @RequestBody UserDTO userDTO) throws URISyntaxException {
        log.debug("REST request to save User : {}", userDTO);

        if (userDTO.getId() != null) {
            throw new BadRequestAlertException("Tài khoản tạo mới không được có sẵn ID", "userManagement", "idexists");
            // Chuyển tên đăng nhập sang chữ thường trước khi so sánh với cơ sở dữ liệu
        } else if (userRepository.findOneByLogin(userDTO.getLogin().toLowerCase(Locale.ENGLISH)).isPresent()) {
            throw new LoginAlreadyUsedException();
        } else if (userRepository.findOneByEmailIgnoreCase(userDTO.getEmail()).isPresent()) {
            throw new EmailAlreadyUsedException();
        } else {
            User newUser = userService.createUser(userDTO);
            mailService.sendCreationEmail(newUser);
            return ResponseEntity.created(new URI("/api/users/" + newUser.getLogin()))
                .headers(HeaderUtil.createAlert(applicationName, "userManagement.created", newUser.getLogin()))
                .body(new UserDTO(newUser));
        }
    }

    /**
     * {@code PUT /users} : Cập nhật thông tin người dùng hiện có.
     *
     * @param userDTO thông tin người dùng cần cập nhật.
     * @return {@link ResponseEntity} với trạng thái {@code 200 (OK)} và body chứa người dùng đã cập nhật.
     * @throws EmailAlreadyUsedException {@code 400 (Bad Request)} nếu email đã được sử dụng.
     * @throws LoginAlreadyUsedException {@code 400 (Bad Request)} nếu tên đăng nhập đã được sử dụng.
     */
    @PutMapping("/users")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<UserDTO> updateUser(@Valid @RequestBody UserDTO userDTO) {
        log.debug("REST request to update User : {}", userDTO);
        if (userDTO.getId() == null) {
            throw new BadRequestAlertException("Invalid id", "userManagement", "idnull");
        }
        Optional<User> existingUser = userRepository.findOneByEmailIgnoreCase(userDTO.getEmail());
        if (existingUser.isPresent() && (!existingUser.get().getId().equals(userDTO.getId()))) {
            throw new EmailAlreadyUsedException();
        }
        existingUser = userRepository.findOneByLogin(userDTO.getLogin().toLowerCase(Locale.ENGLISH));
        if (existingUser.isPresent() && (!existingUser.get().getId().equals(userDTO.getId()))) {
            throw new LoginAlreadyUsedException();
        }
        Optional<UserDTO> updatedUser = userService.updateUser(userDTO);

        return ResponseUtil.wrapOrNotFound(updatedUser,
            HeaderUtil.createAlert(applicationName, "userManagement.updated", userDTO.getLogin()));
    }

    /**
     * {@code GET /users} : lấy danh sách tất cả người dùng.
     *
     * @param pageable thông tin phân trang.
     * @return {@link ResponseEntity} với trạng thái {@code 200 (OK)} và body chứa danh sách người dùng.
     */
    @GetMapping("/users")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<List<UserDTO>> getAllUsers(
        Pageable pageable,
        @RequestParam(value = "role", required = false) String role
    ) {
        if (!onlyContainsAllowedProperties(pageable)) {
            return ResponseEntity.badRequest().build();
        }

        final Page<UserDTO> page = userService.getAllManagedUsers(pageable, role);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return new ResponseEntity<>(page.getContent(), headers, HttpStatus.OK);
    }

    private boolean onlyContainsAllowedProperties(Pageable pageable) {
        return pageable.getSort().stream().map(Sort.Order::getProperty).allMatch(ALLOWED_ORDERED_PROPERTIES::contains);
    }

    /**
     * Lấy danh sách tất cả vai trò.
     * @return danh sách chuỗi tên tất cả vai trò.
     */
    @GetMapping("/users/authorities")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public List<String> getAuthorities() {
        return userService.getAuthorities();
    }

    @GetMapping("/users/by-id/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<UserDTO> getUserById(@PathVariable Long id) {
        log.debug("REST request to get User by id : {}", id);
        return ResponseUtil.wrapOrNotFound(
            userService.getUserWithAuthoritiesById(id)
                .map(UserDTO::new));
    }

    @PostMapping("/users/by-ids")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<List<UserDTO>> getUsersByIds(@RequestBody List<Long> ids) {
        log.debug("REST request to get Users by ids : {}", ids);
        if (ids != null && ids.size() > 100) {
            throw new BadRequestAlertException("Số lượng ID người dùng vượt quá giới hạn (tối đa 100)", "userManagement", "toomanyids");
        }
        return ResponseEntity.ok(userService.getUsersByIds(ids));
    }

    /**
     * {@code GET /users/:login} : lấy thông tin người dùng theo "login".
     *
     * @param login tên đăng nhập của người dùng cần tìm.
     * @return {@link ResponseEntity} với trạng thái {@code 200 (OK)} và body chứa thông tin người dùng, hoặc trạng thái {@code 404 (Not Found)}.
     */
    @GetMapping("/users/{login:" + Constants.LOGIN_REGEX + "}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<UserDTO> getUser(@PathVariable String login) {
        log.debug("REST request to get User : {}", login);
        return ResponseUtil.wrapOrNotFound(
            userService.getUserWithAuthoritiesByLogin(login)
                .map(UserDTO::new));
    }

    /**
     * {@code DELETE /users/:login} : xóa người dùng theo "login".
     *
     * @param login tên đăng nhập của người dùng cần xóa.
     * @return {@link ResponseEntity} với trạng thái {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/users/{login:" + Constants.LOGIN_REGEX + "}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<Void> deleteUser(@PathVariable String login) {
        log.debug("REST request to delete User: {}", login);
        try {
            userService.deleteUser(login);
        } catch (IllegalStateException ex) {
            throw new BadRequestAlertException(ex.getMessage(), "userManagement", "cannotdelete");
        }
        return ResponseEntity.noContent().headers(HeaderUtil.createAlert(applicationName, "userManagement.deleted", login)).build();
    }

    @PutMapping("/users/{id:[0-9]+}/status")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<UserDTO> updateUserStatus(@PathVariable Long id, @RequestParam String status) {
        boolean activated;
        if ("ACTIVE".equalsIgnoreCase(status)) {
            activated = true;
        } else if ("BANNED".equalsIgnoreCase(status) || "INACTIVE".equalsIgnoreCase(status)) {
            activated = false;
        } else {
            throw new BadRequestAlertException(
                "Trạng thái không hợp lệ (chỉ chấp nhận ACTIVE hoặc BANNED)",
                "userManagement",
                "invalidstatus"
            );
        }
        try {
            return ResponseUtil.wrapOrNotFound(userService.updateUserStatus(id, activated));
        } catch (IllegalStateException ex) {
            throw new BadRequestAlertException(ex.getMessage(), "userManagement", "adminprotected");
        }
    }

    @DeleteMapping("/users/{id:[0-9]+}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<Void> deleteUserById(@PathVariable Long id) {
        try {
            if (!userService.deleteUserById(id)) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.noContent()
                .headers(HeaderUtil.createAlert(applicationName, "userManagement.deleted", String.valueOf(id)))
                .build();
        } catch (IllegalStateException ex) {
            throw new BadRequestAlertException(ex.getMessage(), "userManagement", "adminprotected");
        }
    }
}
