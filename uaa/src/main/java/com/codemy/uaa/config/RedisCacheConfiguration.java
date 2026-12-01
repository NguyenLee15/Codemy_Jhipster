package com.codemy.uaa.config;

import com.codemy.uaa.repository.UserRepository;
import io.github.jhipster.config.JHipsterProperties;
import io.github.jhipster.config.cache.PrefixedKeyGenerator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.info.BuildProperties;
import org.springframework.boot.info.GitProperties;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CachingConfigurerSupport;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.cache.interceptor.KeyGenerator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.lang.NonNull;
import org.springframework.lang.Nullable;

import java.time.Duration;
import java.util.Arrays;
import java.util.HashSet;

/**
 * Cấu hình Redis làm bộ nhớ đệm phân tán cho UAA khi chạy môi trường nhiều pod (N-Pod).
 */
@Slf4j
@Configuration
@EnableCaching
@ConditionalOnProperty(name = "application.cache.provider", havingValue = "redis")
public class RedisCacheConfiguration extends CachingConfigurerSupport {

    private GitProperties gitProperties;
    private BuildProperties buildProperties;

    /**
     * Khởi tạo {@link RedisCacheManager} với TTL và danh sách cache user mặc định.
     *
     * @param connectionFactory  factory kết nối Redis.
     * @param jHipsterProperties thuộc tính JHipster chứa cấu hình TTL.
     * @return bean {@link CacheManager} dùng Redis.
     */
    @Bean
    public CacheManager cacheManager(
        RedisConnectionFactory connectionFactory,
        JHipsterProperties jHipsterProperties
    ) {
        long ttlSeconds = jHipsterProperties.getCache().getEhcache().getTimeToLiveSeconds();
        org.springframework.data.redis.cache.RedisCacheConfiguration defaultConfig =
            org.springframework.data.redis.cache.RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofSeconds(ttlSeconds))
                .disableCachingNullValues();

        return RedisCacheManager.builder(connectionFactory)
            .cacheDefaults(defaultConfig)
            .initialCacheNames(
                new HashSet<>(Arrays.asList(
                    UserRepository.USERS_BY_LOGIN_CACHE,
                    UserRepository.USERS_BY_EMAIL_CACHE
                ))
            )
            .build();
    }

    @Autowired(required = false)
    public void setGitProperties(GitProperties gitProperties) {
        this.gitProperties = gitProperties;
    }

    @Autowired(required = false)
    public void setBuildProperties(BuildProperties buildProperties) {
        this.buildProperties = buildProperties;
    }

    /**
     * Tạo {@link KeyGenerator} có tiền tố theo phiên bản Git/Build để tránh xung đột key giữa các bản deploy.
     *
     * @return bean {@link KeyGenerator}.
     */
    @Bean
    @Override
    public KeyGenerator keyGenerator() {
        return new PrefixedKeyGenerator(this.gitProperties, this.buildProperties);
    }

    /**
     * Xử lý lỗi Redis an toàn: ghi log cảnh báo và bỏ qua lỗi cache để ứng dụng fallback xuống DB.
     *
     * @return {@link CacheErrorHandler} chống lỗi Redis làm gián đoạn luồng xác thực.
     */
    @Override
    public CacheErrorHandler errorHandler() {
        return new CacheErrorHandler() {
            @Override
            public void handleCacheGetError(@NonNull RuntimeException exception, @NonNull Cache cache, @NonNull Object key) {
                log.warn("Lỗi đọc Redis cache '{}' với key '{}': {}", cache.getName(), key, exception.getMessage());
            }

            @Override
            public void handleCachePutError(
                @NonNull RuntimeException exception,
                @NonNull Cache cache,
                @NonNull Object key,
                @Nullable Object value
            ) {
                log.warn("Lỗi ghi Redis cache '{}' với key '{}': {}", cache.getName(), key, exception.getMessage());
            }

            @Override
            public void handleCacheEvictError(@NonNull RuntimeException exception, @NonNull Cache cache, @NonNull Object key) {
                log.warn("Lỗi xoá Redis cache '{}' với key '{}': {}", cache.getName(), key, exception.getMessage());
            }

            @Override
            public void handleCacheClearError(@NonNull RuntimeException exception, @NonNull Cache cache) {
                log.warn("Lỗi dọn Redis cache '{}': {}", cache.getName(), exception.getMessage());
            }
        };
    }
}
