package com.codemy.course.module.course.web;

import com.codemy.course.CourseApp;
import com.codemy.course.config.SecurityBeanOverrideConfiguration;
import com.codemy.course.module.course.domain.Category;
import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.Lesson;
import com.codemy.course.module.course.domain.LessonResource;
import com.codemy.course.module.course.domain.Section;
import com.codemy.course.module.course.domain.enumeration.CourseLevel;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import com.codemy.course.module.course.domain.enumeration.ResourceType;
import com.codemy.course.module.course.repository.CategoryRepository;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.repository.LessonRepository;
import com.codemy.course.module.course.repository.LessonResourceRepository;
import com.codemy.course.module.course.repository.SectionRepository;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
@SpringBootTest(classes = {SecurityBeanOverrideConfiguration.class, CourseApp.class})
@Transactional
class CurriculumSecurityIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private SectionRepository sectionRepository;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private LessonResourceRepository lessonResourceRepository;

    @MockBean
    private UserDirectoryPort userDirectoryPort;

    private Course publishedCourse;
    private Course draftCourse;
    private Section publishedSection;
    private Section draftSection;
    private Lesson paidLesson;
    private Lesson previewLesson;

    @BeforeEach
    void setUp() {
        when(userDirectoryPort.findByLogin("learner"))
            .thenReturn(Optional.of(new UserBasicInfo(10L, "learner", "L", "User", "l@test.com", Collections.emptySet())));

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        Category category = new Category();
        category.setName("Cat-" + suffix);
        category.setSlug("cat-" + suffix);
        category = categoryRepository.saveAndFlush(category);

        publishedCourse = new Course();
        publishedCourse.setCategory(category);
        publishedCourse.setInstructorId(999L);
        publishedCourse.setTitle("Paid Course");
        publishedCourse.setSlug("paid-course-" + suffix);
        publishedCourse.setPrice(BigDecimal.valueOf(100));
        publishedCourse.setLevel(CourseLevel.ALL_LEVELS);
        publishedCourse.setStatus(CourseStatus.PUBLISHED);
        publishedCourse = courseRepository.saveAndFlush(publishedCourse);

        draftCourse = new Course();
        draftCourse.setCategory(category);
        draftCourse.setInstructorId(999L);
        draftCourse.setTitle("Draft Course");
        draftCourse.setSlug("draft-course-" + suffix);
        draftCourse.setPrice(BigDecimal.valueOf(100));
        draftCourse.setLevel(CourseLevel.ALL_LEVELS);
        draftCourse.setStatus(CourseStatus.DRAFT);
        draftCourse = courseRepository.saveAndFlush(draftCourse);

        publishedSection = new Section();
        publishedSection.setCourse(publishedCourse);
        publishedSection.setTitle("Section 1");
        publishedSection.setOrderIndex(1);
        publishedSection = sectionRepository.saveAndFlush(publishedSection);

        draftSection = new Section();
        draftSection.setCourse(draftCourse);
        draftSection.setTitle("Draft Section");
        draftSection.setOrderIndex(1);
        draftSection = sectionRepository.saveAndFlush(draftSection);

        paidLesson = new Lesson();
        paidLesson.setSection(publishedSection);
        paidLesson.setTitle("Paid Lesson");
        paidLesson.setVideoUrl("https://cdn.example.com/paid.mp4");
        paidLesson.setDurationSeconds(120);
        paidLesson.setOrderIndex(1);
        paidLesson.setFreePreview(false);
        paidLesson.setStatus(LessonStatus.PUBLISHED);
        paidLesson = lessonRepository.saveAndFlush(paidLesson);

        previewLesson = new Lesson();
        previewLesson.setSection(publishedSection);
        previewLesson.setTitle("Preview Lesson");
        previewLesson.setVideoUrl("https://cdn.example.com/preview.mp4");
        previewLesson.setDurationSeconds(60);
        previewLesson.setOrderIndex(2);
        previewLesson.setFreePreview(true);
        previewLesson.setStatus(LessonStatus.PUBLISHED);
        previewLesson = lessonRepository.saveAndFlush(previewLesson);

        LessonResource paidResource = new LessonResource();
        paidResource.setLesson(paidLesson);
        paidResource.setTitle("Paid PDF");
        paidResource.setResourceUrl("https://cdn.example.com/paid.pdf");
        paidResource.setResourceType(ResourceType.DOCUMENT_PDF);
        lessonResourceRepository.saveAndFlush(paidResource);

        LessonResource previewResource = new LessonResource();
        previewResource.setLesson(previewLesson);
        previewResource.setTitle("Preview PDF");
        previewResource.setResourceUrl("https://cdn.example.com/preview.pdf");
        previewResource.setResourceType(ResourceType.DOCUMENT_PDF);
        lessonResourceRepository.saveAndFlush(previewResource);
    }

    @Test
    @WithMockUser(username = "learner", authorities = "ROLE_LEARNER")
    void should_maskPaidLessonVideoUrl_when_learnerListsLessons() throws Exception {
        mockMvc.perform(get("/api/sections/" + publishedSection.getId() + "/lessons"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[0].videoUrl").value(nullValue()))
            .andExpect(jsonPath("$[1].videoUrl").value("https://cdn.example.com/preview.mp4"));
    }

    @Test
    @WithMockUser(username = "admin", authorities = "ROLE_ADMIN")
    void should_exposeVideoUrl_when_adminListsLessons() throws Exception {
        mockMvc.perform(get("/api/sections/" + publishedSection.getId() + "/lessons"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].videoUrl").value("https://cdn.example.com/paid.mp4"));
    }

    @Test
    @WithMockUser(username = "learner", authorities = "ROLE_LEARNER")
    void should_rejectNonPreviewLessonResources_when_learnerRequestsThem() throws Exception {
        mockMvc.perform(get("/api/lessons/" + paidLesson.getId() + "/resources"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/lessons/" + previewLesson.getId() + "/resources"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].resourceUrl").value("https://cdn.example.com/preview.pdf"));
    }

    @Test
    @WithMockUser(username = "learner", authorities = "ROLE_LEARNER")
    void should_rejectDraftCourseSections_when_learnerRequestsThem() throws Exception {
        mockMvc.perform(get("/api/courses/" + draftCourse.getId() + "/sections"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/sections/" + draftSection.getId() + "/lessons"))
            .andExpect(status().isBadRequest());
    }
}
