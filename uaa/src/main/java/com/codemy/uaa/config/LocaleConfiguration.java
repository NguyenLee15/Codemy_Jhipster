package com.codemy.uaa.config;

import io.github.jhipster.config.locale.AngularCookieLocaleResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.i18n.LocaleChangeInterceptor;

/**
 * Cấu hình đa ngôn ngữ (i18n) dựa trên cookie và query param {@code language}.
 */
@Configuration
public class LocaleConfiguration implements WebMvcConfigurer {

    /**
     * Khởi tạo {@link LocaleResolver} đọc/ghi cookie {@code NG_TRANSLATE_LANG_KEY}.
     *
     * @return bean {@link LocaleResolver}.
     */
    @Bean
    public LocaleResolver localeResolver() {
        AngularCookieLocaleResolver cookieLocaleResolver = new AngularCookieLocaleResolver();
        cookieLocaleResolver.setCookieName("NG_TRANSLATE_LANG_KEY");
        return cookieLocaleResolver;
    }

    /**
     * Đăng ký {@link LocaleChangeInterceptor} để chuyển đổi locale qua tham số {@code language}.
     *
     * @param registry bộ đăng ký interceptor của Spring MVC.
     */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        LocaleChangeInterceptor localeChangeInterceptor = new LocaleChangeInterceptor();
        localeChangeInterceptor.setParamName("language");
        registry.addInterceptor(localeChangeInterceptor);
    }
}
