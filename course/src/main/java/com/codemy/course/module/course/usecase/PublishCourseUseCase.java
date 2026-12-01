package com.codemy.course.module.course.usecase;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import com.codemy.course.module.course.mapper.CourseMapper;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.repository.LessonRepository;
import com.codemy.course.module.course.service.dto.CourseDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import com.codemy.course.security.AuthoritiesConstants;
import com.codemy.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Xuất bản khóa học từ trạng thái DRAFT sau khi kiểm tra quyền sở hữu qua {@link CourseAccessPolicy}
 * và đảm bảo có ít nhất 1 bài học đã xuất bản.
 */
@Component
@RequiredArgsConstructor
public class PublishCourseUseCase {

    private static final String ENTITY_NAME = "course";

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final UserDirectoryPort userDirectoryPort;
    private final CourseAccessPolicy courseAccessPolicy;
    private final CourseMapper courseMapper;

    @Transactional
    public CourseDTO execute(Long courseId) {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", ENTITY_NAME, "unauthenticated"));
        UserBasicInfo actor = userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy thông tin người dùng", ENTITY_NAME, "usernotfound"));

        Course course = courseRepository.findOneWithCategoryById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "notfound"));

        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);
        if (!courseAccessPolicy.canModify(course, actor.getId(), isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền xuất bản khóa học này", ENTITY_NAME, "forbidden");
        }
        if (course.getStatus() == CourseStatus.ARCHIVED) {
            throw new DomainAlertException("Không thể xuất bản khóa học đã lưu trữ", ENTITY_NAME, "invalidstatus");
        }
        if (lessonRepository.countBySectionCourseIdAndStatus(courseId, LessonStatus.PUBLISHED) <= 0) {
            throw new DomainAlertException("Khóa học cần có ít nhất 1 bài học đã xuất bản", ENTITY_NAME, "nopublishedlesson");
        }

        course.setStatus(CourseStatus.PUBLISHED);
        return courseMapper.toDto(courseRepository.save(course));
    }
}
