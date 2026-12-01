package com.codemy.gateway;

import io.github.jhipster.config.DefaultProfileUtil;

import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;

/**
 * Lớp Java hỗ trợ cung cấp giải pháp thay thế cho việc tạo {@code web.xml}.
 * Lớp này chỉ được gọi khi ứng dụng được triển khai lên Servlet container như Tomcat, JBoss, v.v.
 */
public class ApplicationWebXml extends SpringBootServletInitializer {

    @Override
    protected SpringApplicationBuilder configure(SpringApplicationBuilder application) {
        // Thiết lập profile mặc định khi chưa có profile nào được cấu hình.
        DefaultProfileUtil.addDefaultProfile(application.application());
        return application.sources(GatewayApp.class);
    }
}
