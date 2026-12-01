package com.codemy.course.module.learning.service.impl;

import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import com.codemy.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Hỗ trợ xác thực người dùng hiện tại, quyền ghi danh khóa học và tính hợp lệ của bài học trong module learning.
 */
@Component
@RequiredArgsConstructor
public class LearningAccessSupport {

    private final CourseQueryPort courseQueryPort;
    private final EnrollmentQueryPort enrollmentQueryPort;
    private final UserDirectoryPort userDirectoryPort;

    /**
     * Lấy thông tin người dùng hiện tại từ SecurityContext và UAA.
     */
    public UserBasicInfo resolveCurrentUser(String entityName) {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", entityName, "unauthenticated"));
        return userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy thông tin người dùng", entityName, "usernotfound"));
    }

    /**
     * Xác thực người dùng hiện tại và kiểm tra quyền truy cập khóa học.
     */
    public UserBasicInfo resolveEnrolledUser(Long courseId, String entityName) {
        UserBasicInfo user = resolveCurrentUser(entityName);
        if (!enrollmentQueryPort.hasCourseAccess(user.getId(), courseId)) {
            throw new DomainAlertException("Bạn chưa đăng ký khóa học này", entityName, "notenrolled");
        }
        return user;
    }

    /**
     * Xác thực người dùng, kiểm tra quyền truy cập khóa học và xác nhận bài học thuộc khóa học.
     */
    public UserBasicInfo resolveEnrolledUserAndVerifyLesson(Long courseId, Long lessonId, String entityName) {
        UserBasicInfo user = resolveEnrolledUser(courseId, entityName);
        if (!courseQueryPort.existsLessonInCourse(courseId, lessonId)) {
            throw new DomainAlertException("Bài học không thuộc khóa học này", entityName, "lessonnotfound");
        }
        return user;
    }
}
