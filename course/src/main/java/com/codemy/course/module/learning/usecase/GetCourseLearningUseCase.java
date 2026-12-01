package com.codemy.course.module.learning.usecase;

import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.course.port.dto.LessonBasicInfo;
import com.codemy.course.module.course.port.dto.LessonResourceBasicInfo;
import com.codemy.course.module.course.port.dto.SectionBasicInfo;
import com.codemy.course.module.learning.domain.LessonProgress;
import com.codemy.course.module.learning.repository.LessonProgressRepository;
import com.codemy.course.module.learning.service.dto.CourseLearningDTO;
import com.codemy.course.module.learning.service.impl.LearningAccessSupport;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class GetCourseLearningUseCase {

    private static final String ENTITY_NAME = "learning";

    private final CourseQueryPort courseQueryPort;
    private final LearningAccessSupport learningAccessSupport;
    private final LessonProgressRepository lessonProgressRepository;

    @Transactional(readOnly = true)
    public CourseLearningDTO execute(Long courseId) {
        UserBasicInfo user = learningAccessSupport.resolveCurrentUser(ENTITY_NAME);

        CourseBasicInfo course = courseQueryPort.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));

        learningAccessSupport.resolveEnrolledUser(courseId, ENTITY_NAME);

        List<SectionBasicInfo> curriculum = courseQueryPort.getCurriculum(courseId);
        Map<Long, LessonProgress> progressByLesson = lessonProgressRepository.findAllByUserIdAndCourseId(user.getId(), courseId)
            .stream()
            .collect(Collectors.toMap(LessonProgress::getLessonId, Function.identity(), (a, b) -> a));

        int totalLessons = 0;
        int completedLessons = 0;

        List<CourseLearningDTO.SectionProgressItem> sections = new java.util.ArrayList<>();
        for (SectionBasicInfo sec : curriculum) {
            List<CourseLearningDTO.LessonProgressItem> lessonItems = new java.util.ArrayList<>();
            for (LessonBasicInfo lesson : sec.getLessons()) {
                totalLessons++;
                LessonProgress lp = progressByLesson.get(lesson.getId());
                boolean completed = lp != null && Boolean.TRUE.equals(lp.getCompleted());
                if (completed) {
                    completedLessons++;
                }
                int pos = lp != null && lp.getLastPositionSeconds() != null ? lp.getLastPositionSeconds() : 0;
                lessonItems.add(new CourseLearningDTO.LessonProgressItem(
                    lesson.getId(),
                    lesson.getTitle(),
                    lesson.getVideoUrl(),
                    lesson.getDurationSeconds(),
                    lesson.getOrderIndex(),
                    completed,
                    pos
                ));
            }
            sections.add(new CourseLearningDTO.SectionProgressItem(sec.getId(), sec.getTitle(), sec.getOrderIndex(), lessonItems));
        }

        return new CourseLearningDTO(course.getId(), course.getTitle(), totalLessons, completedLessons, sections);
    }

    @Transactional(readOnly = true)
    public List<LessonResourceBasicInfo> getLessonResources(Long courseId, Long lessonId) {
        learningAccessSupport.resolveEnrolledUserAndVerifyLesson(courseId, lessonId, ENTITY_NAME);
        return courseQueryPort.getLessonResources(lessonId);
    }
}
