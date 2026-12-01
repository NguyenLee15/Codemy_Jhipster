package com.codemy.course.config;

import com.fasterxml.jackson.datatype.hibernate5.Hibernate5Module;
import com.fasterxml.jackson.datatype.jdk8.Jdk8Module;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.zalando.problem.ProblemModule;
import org.zalando.problem.violations.ConstraintViolationProblemModule;

/**
 * Cấu hình các Jackson module bổ sung cho {@code ObjectMapper}.
 */
@Configuration
public class JacksonConfiguration {

    /**
     * Hỗ trợ Java date và time API ({@code java.time.*}).
     *
     * @return module Jackson tương ứng.
     */
    @Bean
    public JavaTimeModule javaTimeModule() {
        return new JavaTimeModule();
    }

    /**
     * Hỗ trợ các kiểu dữ liệu JDK 8 như {@link java.util.Optional}.
     *
     * @return module Jackson tương ứng.
     */
    @Bean
    public Jdk8Module jdk8TimeModule() {
        return new Jdk8Module();
    }

    /**
     * Hỗ trợ các kiểu Hibernate (proxy, lazy collection) trong Jackson.
     *
     * @return module Jackson tương ứng.
     */
    @Bean
    public Hibernate5Module hibernate5Module() {
        return new Hibernate5Module();
    }

    /**
     * Module tuần tự hóa/giải tuần tự hóa lỗi chuẩn RFC 7807 Problem.
     *
     * @return module Jackson tương ứng.
     */
    @Bean
    public ProblemModule problemModule() {
        return new ProblemModule();
    }

    /**
     * Module tuần tự hóa/giải tuần tự hóa {@code ConstraintViolationProblem}.
     *
     * @return module Jackson tương ứng.
     */
    @Bean
    public ConstraintViolationProblemModule constraintViolationProblemModule() {
        return new ConstraintViolationProblemModule();
    }
}
