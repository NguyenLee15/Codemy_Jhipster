package com.codemy.uaa;

import io.github.jhipster.config.DefaultProfileUtil;

import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;

/**
 * Lớp Java hỗ trợ thay thế cho việc tạo tệp {@code web.xml}.
 * Lớp này chỉ được gọi khi ứng dụng được triển khai lên Servlet container như Tomcat, JBoss, v.v.
 */
public class ApplicationWebXml extends SpringBootServletInitializer {

    @Override
    protected SpringApplicationBuilder configure(SpringApplicationBuilder application) {
        // Thiết lập profile mặc định khi chưa cấu hình profile.
        DefaultProfileUtil.addDefaultProfile(application.application());
        return application.sources(UaaApp.class);
    }
}
