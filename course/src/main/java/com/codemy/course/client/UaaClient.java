package com.codemy.course.client;

import lombok.Data;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.Set;

/**
 * Feign client giao tiếp nội bộ với dịch vụ UAA để tra cứu thông tin người dùng.
 */
@AuthorizedFeignClient(name = "uaa")
public interface UaaClient {

    /**
     * Lấy thông tin người dùng theo tên đăng nhập.
     *
     * @param login tên đăng nhập.
     * @return thông tin {@link UaaUserDTO}.
     */
    @GetMapping("/api/users/{login}")
    UaaUserDTO getUserByLogin(@PathVariable("login") String login);

    /**
     * Lấy thông tin người dùng theo ID.
     *
     * @param id mã người dùng.
     * @return thông tin {@link UaaUserDTO}.
     */
    @GetMapping("/api/users/by-id/{id}")
    UaaUserDTO getUserById(@PathVariable("id") Long id);

    /**
     * Lấy danh sách người dùng theo tập ID (UAA giới hạn tối đa 100 ID mỗi lượt gọi).
     *
     * @param ids danh sách ID người dùng.
     * @return danh sách {@link UaaUserDTO}.
     */
    @PostMapping("/api/users/by-ids")
    List<UaaUserDTO> getUsersByIds(@RequestBody List<Long> ids);

    /**
     * DTO rút gọn thông tin người dùng trả về từ UAA.
     */
    @Data
    class UaaUserDTO {
        private Long id;
        private String login;
        private String firstName;
        private String lastName;
        private String email;
        private Set<String> authorities;
    }
}
