package com.codemy.uaa.web.rest;

import com.codemy.uaa.UaaApp;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.stream.Collectors;
import java.util.stream.LongStream;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
@SpringBootTest(classes = UaaApp.class)
class UserResourceSecurityIT {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @WithMockUser(username = "learner", authorities = "ROLE_LEARNER")
    void should_returnForbidden_when_learnerListsOrQueriesUsers() throws Exception {
        mockMvc.perform(get("/api/users"))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users/by-id/1"))
            .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/users/by-ids")
                .contentType(MediaType.APPLICATION_JSON)
                .content("[1,2]"))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users/admin"))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin", authorities = "ROLE_ADMIN")
    void should_returnBadRequest_when_byIdsExceeds100() throws Exception {
        String tooManyIds = LongStream.rangeClosed(1, 101)
            .mapToObj(String::valueOf)
            .collect(Collectors.joining(",", "[", "]"));

        mockMvc.perform(post("/api/users/by-ids")
                .contentType(MediaType.APPLICATION_JSON)
                .content(tooManyIds))
            .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "admin", authorities = "ROLE_ADMIN")
    void should_echoCorrelationIdHeader_when_provided() throws Exception {
        mockMvc.perform(get("/api/account")
                .header("X-Correlation-Id", "trace-test-123"))
            .andExpect(header().string("X-Correlation-Id", "trace-test-123"));
    }
}
