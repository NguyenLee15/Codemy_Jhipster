package com.codemy.course.module.shared.adapter;

import com.codemy.course.client.UaaClient;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UaaUserDirectoryAdapterTest {

    @Mock
    private UaaClient uaaClient;

    @InjectMocks
    private UaaUserDirectoryAdapter adapter;

    @Test
    void should_chunkIntoBatchesOf100_when_moreThan100UserIdsRequested() {
        List<Long> ids = new ArrayList<>();
        for (long i = 1; i <= 250; i++) {
            ids.add(i);
        }
        when(uaaClient.getUsersByIds(anyList())).thenAnswer(inv -> {
            List<Long> batch = inv.getArgument(0);
            List<UaaClient.UaaUserDTO> res = new ArrayList<>();
            for (Long id : batch) {
                UaaClient.UaaUserDTO dto = new UaaClient.UaaUserDTO();
                dto.setId(id);
                dto.setLogin("user" + id);
                dto.setAuthorities(Collections.emptySet());
                res.add(dto);
            }
            return res;
        });

        List<UserBasicInfo> result = adapter.findByIds(ids);

        assertThat(result).hasSize(250);
        verify(uaaClient, times(3)).getUsersByIds(anyList());
    }
}
