package com.codemy.gateway.web.rest.vm;

import java.util.List;

import lombok.Getter;
import lombok.Setter;
import org.springframework.cloud.client.ServiceInstance;

/**
 * View Model lưu trữ thông tin một route được quản lý bởi Gateway.
 */
@Getter
@Setter
public class RouteVM {

    private String path;

    private String serviceId;

    private List<ServiceInstance> serviceInstances;
}
