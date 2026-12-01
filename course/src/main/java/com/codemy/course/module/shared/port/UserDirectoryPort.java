package com.codemy.course.module.shared.port;

import com.codemy.course.module.shared.port.dto.UserBasicInfo;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Port tra cứu thông tin định danh/hồ sơ người dùng từ dịch vụ Auth (UAA) bên ngoài.
 */
public interface UserDirectoryPort {

    Optional<UserBasicInfo> findById(Long userId);

    Optional<UserBasicInfo> findByLogin(String login);

    List<UserBasicInfo> findByIds(Collection<Long> userIds);
}
