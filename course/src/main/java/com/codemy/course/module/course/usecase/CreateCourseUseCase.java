package com.codemy.course.module.course.usecase;

import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.service.CourseService;
import com.codemy.course.module.course.service.dto.CourseDTO;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import com.codemy.course.security.SecurityUtils;
import com.codemy.course.module.shared.exception.DomainAlertException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Điều phối tạo khóa học mới: lấy thông tin giảng viên từ UAA qua {@link UserDirectoryPort},
 * sau đó lưu khóa học qua {@link CourseService}.
 */
@Component
@RequiredArgsConstructor
public class CreateCourseUseCase {

    private static final String ENTITY_NAME = "course";

    private final CourseService courseService;
    private final UserDirectoryPort userDirectoryPort;

    @Transactional
    public CourseDTO execute(CourseDTO dto) {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", ENTITY_NAME, "unauthenticated"));

        UserBasicInfo instructor = userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy tài khoản giảng viên", ENTITY_NAME, "usernotfound"));

        dto.setId(null);
        dto.setInstructorId(instructor.getId());
        dto.setStatus(CourseStatus.DRAFT);
        return courseService.save(dto);
    }
}
