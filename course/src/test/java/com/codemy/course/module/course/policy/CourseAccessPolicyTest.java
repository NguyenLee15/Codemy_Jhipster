package com.codemy.course.module.course.policy;

import com.codemy.course.module.course.domain.Course;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CourseAccessPolicyTest {

    private final CourseAccessPolicy policy = new CourseAccessPolicy();

    @Test
    void should_allowModify_when_actorIsAdmin() {
        Course course = new Course();
        course.setInstructorId(10L);

        assertThat(policy.canModify(course, 99L, true)).isTrue();
    }

    @Test
    void should_allowModify_when_actorIsOwnerInstructor() {
        Course course = new Course();
        course.setInstructorId(10L);

        assertThat(policy.canModify(course, 10L, false)).isTrue();
    }

    @Test
    void should_denyModify_when_actorIsDifferentInstructor() {
        Course course = new Course();
        course.setInstructorId(10L);

        assertThat(policy.canModify(course, 20L, false)).isFalse();
    }
}
