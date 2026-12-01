package com.codemy.course;

import io.github.jhipster.config.DefaultProfileUtil;

import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;

/**
 * Lớp hỗ trợ thay thế cho việc tạo tệp {@code web.xml}.
 * Chỉ được gọi khi ứng dụng triển khai lên Servlet container như Tomcat, JBoss, v.v.
 */
public class ApplicationWebXml extends SpringBootServletInitializer {

    @Override
    protected SpringApplicationBuilder configure(SpringApplicationBuilder application) {
        // Đặt profile mặc định khi chưa có profile nào được cấu hình.
        DefaultProfileUtil.addDefaultProfile(application.application());
        return application.sources(CourseApp.class);
    }
}
