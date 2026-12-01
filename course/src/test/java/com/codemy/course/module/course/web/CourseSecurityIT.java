package com.codemy.course.module.course.web;

import com.codemy.course.CourseApp;
import com.codemy.course.config.SecurityBeanOverrideConfiguration;
import com.codemy.course.module.course.domain.Category;
import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.enumeration.CourseLevel;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.repository.CategoryRepository;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.when;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
@SpringBootTest(classes = {SecurityBeanOverrideConfiguration.class, CourseApp.class})
@Transactional
class CourseSecurityIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CourseRepository courseRepository;

    @MockBean
    private UserDirectoryPort userDirectoryPort;

    @Test
    @WithMockUser(username = "learner", authorities = "ROLE_LEARNER")
    void should_returnForbidden_when_learnerCreatesCourse() throws Exception {
        String body = "{\"categoryId\":1,\"title\":\"Test\",\"slug\":\"test\",\"price\":0,\"level\":\"ALL_LEVELS\"}";
        mockMvc.perform(post("/api/courses")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "learner", authorities = "ROLE_LEARNER")
    void should_returnForbidden_when_learnerCreatesCategory() throws Exception {
        String body = "{\"name\":\"Java\",\"slug\":\"java\"}";
        mockMvc.perform(post("/api/categories")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "learner", authorities = "ROLE_LEARNER")
    void should_rejectDraftCourse_when_learnerRequestsGetOne() throws Exception {
        when(userDirectoryPort.findByLogin("learner"))
            .thenReturn(Optional.of(new UserBasicInfo(10L, "learner", "L", "User", "l@test.com", Collections.emptySet())));

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        Category category = new Category();
        category.setName("DraftCat-" + suffix);
        category.setSlug("draft-cat-" + suffix);
        category = categoryRepository.saveAndFlush(category);

        Course draft = new Course();
        draft.setCategory(category);
        draft.setInstructorId(999L);
        draft.setTitle("Secret Draft");
        draft.setSlug("secret-draft-" + suffix);
        draft.setPrice(BigDecimal.TEN);
        draft.setLevel(CourseLevel.ALL_LEVELS);
        draft.setStatus(CourseStatus.DRAFT);
        draft = courseRepository.saveAndFlush(draft);

        mockMvc.perform(get("/api/courses/" + draft.getId()))
            .andExpect(status().isBadRequest());
    }

    @Test
    void should_allowPublicCatalogRead_and_rejectPrivateEndpoints_when_anonymous() throws Exception {
        mockMvc.perform(get("/api/courses?page=0&size=6"))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/categories?page=0&size=100"))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/enrollments/my"))
            .andExpect(status().isUnauthorized());
    }
}
