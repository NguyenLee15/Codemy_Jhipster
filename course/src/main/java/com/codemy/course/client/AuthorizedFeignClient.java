package com.codemy.course.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.core.annotation.AliasFor;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Meta-annotation mở rộng {@link FeignClient} có cấu hình OAuth2 interceptor mặc định.
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
@Documented
@FeignClient
public @interface AuthorizedFeignClient {

    @AliasFor(annotation = FeignClient.class, attribute = "name")
    String name() default "";

    @AliasFor(annotation = FeignClient.class, attribute = "configuration")
    Class<?>[] configuration() default OAuth2InterceptedFeignConfiguration.class;

    /**
     * URL tuyệt đối hoặc hostname có thể phân giải (không bắt buộc giao thức).
     * @return URL.
     */
    @AliasFor(annotation = FeignClient.class, attribute = "url")
    String url() default "";

    /**
     * Có giải mã mã lỗi 404 thay vì ném FeignException hay không.
     * @return true nếu giải mã 404; ngược lại false.
     */
    @AliasFor(annotation = FeignClient.class, attribute = "decode404")
    boolean decode404() default false;

    /**
     * Lớp fallback cho Feign client interface tương ứng. Lớp fallback phải
     * triển khai interface được gắn annotation này và là một Spring bean hợp lệ.
     * @return lớp fallback cho Feign client interface tương ứng.
     */
    @AliasFor(annotation = FeignClient.class, attribute = "fallback")
    Class<?> fallback() default void.class;

    /**
     * Tiền tố đường dẫn áp dụng cho tất cả ánh xạ ở mức phương thức. Có thể dùng cùng hoặc không cần {@code @RibbonClient}.
     * @return tiền tố đường dẫn cho tất cả ánh xạ ở mức phương thức.
     */
    @AliasFor(annotation = FeignClient.class, attribute = "path")
    String path() default "";
}
