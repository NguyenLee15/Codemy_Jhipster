package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import com.codemy.course.security.AuthoritiesConstants;
import com.codemy.course.security.SecurityUtils;

/**
 * Helper dùng chung kiểm tra quyền truy cập/chỉnh sửa khóa học và lấy thông tin người dùng hiện tại.
 */
final class CourseAccessSupport {

    private CourseAccessSupport() {
    }

    static boolean canManageCourse(
        Course course,
        CourseAccessPolicy courseAccessPolicy,
        UserDirectoryPort userDirectoryPort
    ) {
        if (!SecurityUtils.isAuthenticated()) {
            return false;
        }
        if (SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN)) {
            return true;
        }
        return SecurityUtils.getCurrentUserLogin()
            .flatMap(userDirectoryPort::findByLogin)
            .map(actor -> courseAccessPolicy.canModify(course, actor.getId(), false))
            .orElse(false);
    }

    static Long resolveCurrentUserId(String entityName, UserDirectoryPort userDirectoryPort) {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", entityName, "unauthenticated"));
        UserBasicInfo actor = userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy thông tin người dùng", entityName, "usernotfound"));
        return actor.getId();
    }

    static void assertCanModify(
        Course course,
        String entityName,
        String forbiddenMessage,
        CourseAccessPolicy courseAccessPolicy,
        UserDirectoryPort userDirectoryPort
    ) {
        Long actorUserId = resolveCurrentUserId(entityName, userDirectoryPort);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);
        if (!courseAccessPolicy.canModify(course, actorUserId, isAdmin)) {
            throw new DomainAlertException(forbiddenMessage, entityName, "forbidden");
        }
    }
}
