package com.codemy.course.aop.logging;

import io.github.jhipster.config.JHipsterConstants;
import lombok.RequiredArgsConstructor;

import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.AfterThrowing;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Pointcut;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

import java.util.Arrays;

/**
 * Aspect ghi log thực thi của các thành phần Spring service và repository.
 * Mặc định chỉ chạy với profile "dev".
 */
@RequiredArgsConstructor
@Aspect
public class LoggingAspect {

    private final Environment env;

    /**
     * Pointcut khớp với tất cả repository, service và Web REST endpoint.
     */
    @Pointcut("within(@org.springframework.stereotype.Repository *)" +
        " || within(@org.springframework.stereotype.Service *)" +
        " || within(@org.springframework.web.bind.annotation.RestController *)")
    public void springBeanPointcut() {
        // Phương thức trống vì đây chỉ là Pointcut, phần triển khai nằm trong các advice.
    }

    /**
     * Pointcut khớp với tất cả Spring bean trong các package chính của ứng dụng.
     */
    @Pointcut("within(com.codemy.course.repository..*)" +
        " || within(com.codemy.course.service..*)" +
        " || within(com.codemy.course.module..*)" +
        " || within(com.codemy.course.web.rest..*)")
    public void applicationPackagePointcut() {
        // Phương thức trống vì đây chỉ là Pointcut, phần triển khai nằm trong các advice.
    }

    /**
     * Lấy {@link Logger} gắn với {@link JoinPoint} tương ứng.
     *
     * @param joinPoint join point cần lấy logger.
     * @return {@link Logger} gắn với {@link JoinPoint} đã cho.
     */
    private Logger logger(JoinPoint joinPoint) {
        return LoggerFactory.getLogger(joinPoint.getSignature().getDeclaringTypeName());
    }

    /**
     * Advice ghi log khi phương thức ném ngoại lệ.
     *
     * @param joinPoint join point của advice.
     * @param e ngoại lệ phát sinh.
     */
    @AfterThrowing(pointcut = "applicationPackagePointcut() && springBeanPointcut()", throwing = "e")
    public void logAfterThrowing(JoinPoint joinPoint, Throwable e) {
        if (env.acceptsProfiles(Profiles.of(JHipsterConstants.SPRING_PROFILE_DEVELOPMENT))) {
            logger(joinPoint)
                .error(
                    "Exception in {}() with cause = '{}' and exception = '{}'",
                    joinPoint.getSignature().getName(),
                    e.getCause() != null ? e.getCause() : "NULL",
                    e.getMessage(),
                    e
                );
        } else {
            logger(joinPoint)
                .error(
                    "Exception in {}() with cause = {}",
                    joinPoint.getSignature().getName(),
                    e.getCause() != null ? e.getCause() : "NULL"
                );
        }
    }

    /**
     * Advice ghi log khi vào và thoát khỏi phương thức.
     *
     * @param joinPoint join point của advice.
     * @return kết quả thực thi.
     * @throws Throwable ném ra {@link IllegalArgumentException}.
     */
    @Around("applicationPackagePointcut() && springBeanPointcut()")
    public Object logAround(ProceedingJoinPoint joinPoint) throws Throwable {
        Logger log = logger(joinPoint);
        if (log.isDebugEnabled()) {
            log.debug("Enter: {}() with argument[s] = {}", joinPoint.getSignature().getName(), Arrays.toString(joinPoint.getArgs()));
        }
        try {
            Object result = joinPoint.proceed();
            if (log.isDebugEnabled()) {
                log.debug("Exit: {}() with result = {}", joinPoint.getSignature().getName(), result);
            }
            return result;
        } catch (IllegalArgumentException e) {
            log.error("Illegal argument: {} in {}()", Arrays.toString(joinPoint.getArgs()), joinPoint.getSignature().getName());
            throw e;
        }
    }
}
