package com.codemy.course.module.course.policy;

import com.codemy.course.module.course.domain.Course;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Chính sách phân quyền domain thuần túy cho Course — không inject Repository, không phụ thuộc HTTP context.
 */
@Component
public class CourseAccessPolicy {

    public boolean canModify(Course course, Long actorUserId, boolean isAdmin) {
        if (isAdmin) {
            return true;
        }
        return course != null && actorUserId != null && Objects.equals(course.getInstructorId(), actorUserId);
    }
}
