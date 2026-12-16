package com.codemy.course.module.shared.adapter;

import com.codemy.course.client.UaaClient;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Adapter chuyển đổi các lời gọi {@link UserDirectoryPort} thành HTTP request tới {@link UaaClient}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UaaUserDirectoryAdapter implements UserDirectoryPort {

    private static final int BATCH_SIZE = 100;

    private final UaaClient uaaClient;

    @Override
    public Optional<UserBasicInfo> findById(Long userId) {
        if (userId == null) {
            return Optional.empty();
        }
        try {
            return Optional.ofNullable(uaaClient.getUserById(userId)).map(this::toBasicInfo);
        } catch (FeignException.NotFound ex) {
            return Optional.empty();
        }
    }

    @Override
    public Optional<UserBasicInfo> findByLogin(String login) {
        if (login == null || login.trim().isEmpty()) {
            return Optional.empty();
        }
        try {
            return Optional.ofNullable(uaaClient.getUserByLogin(login.trim())).map(this::toBasicInfo);
        } catch (FeignException.NotFound ex) {
            return Optional.empty();
        }
    }

    @Override
    public List<UserBasicInfo> findByIds(Collection<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return Collections.emptyList();
        }
        List<Long> uniqueIds = userIds.stream()
            .filter(Objects::nonNull)
            .distinct()
            .collect(Collectors.toList());
        if (uniqueIds.isEmpty()) {
            return Collections.emptyList();
        }

        List<UserBasicInfo> result = new ArrayList<>();
        for (int i = 0; i < uniqueIds.size(); i += BATCH_SIZE) {
            List<Long> batch = uniqueIds.subList(i, Math.min(i + BATCH_SIZE, uniqueIds.size()));
            try {
                List<UaaClient.UaaUserDTO> dtos = uaaClient.getUsersByIds(batch);
                if (dtos != null) {
                    for (UaaClient.UaaUserDTO dto : dtos) {
                        result.add(toBasicInfo(dto));
                    }
                }
            } catch (FeignException ex) {
                log.warn("Failed to fetch user batch from UAA, falling back to default names: {}", ex.getMessage());
            }
        }
        return result;
    }

    private UserBasicInfo toBasicInfo(UaaClient.UaaUserDTO dto) {
        return new UserBasicInfo(
            dto.getId(),
            dto.getLogin(),
            dto.getFirstName(),
            dto.getLastName(),
            dto.getEmail(),
            dto.getAuthorities()
        );
    }
}
