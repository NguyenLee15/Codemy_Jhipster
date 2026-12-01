package com.codemy.course.config;

import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * Cấu hình JPA entities, repositories, auditing và transaction cho dịch vụ Course.
 */
@Configuration
@EntityScan({"com.codemy.course.domain", "com.codemy.course.module", "com.codemy.course.repository"})
@EnableJpaRepositories({"com.codemy.course.repository", "com.codemy.course.module"})
@EnableJpaAuditing(auditorAwareRef = "springSecurityAuditorAware")
@EnableTransactionManagement
public class DatabaseConfiguration {
}
