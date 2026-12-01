package com.codemy.gateway.gateway.accesscontrol;

import io.github.jhipster.config.JHipsterProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import java.util.List;
import java.util.Map;

import org.springframework.cloud.netflix.zuul.filters.Route;
import org.springframework.cloud.netflix.zuul.filters.RouteLocator;
import org.springframework.http.HttpStatus;

import com.netflix.zuul.ZuulFilter;
import com.netflix.zuul.context.RequestContext;

/**
 * Zuul filter giới hạn quyền truy cập vào các endpoint của microservice backend.
 */
@Slf4j
@RequiredArgsConstructor
public class AccessControlFilter extends ZuulFilter {

    private final RouteLocator routeLocator;

    private final JHipsterProperties jHipsterProperties;

    @Override
    public String filterType() {
        return "pre";
    }

    @Override
    public int filterOrder() {
        return 0;
    }

    /**
     * Lọc các yêu cầu đến những endpoint không nằm trong danh sách endpoint microservice được cấp phép.
     */
    @Override
    public boolean shouldFilter() {
        String requestUri = RequestContext.getCurrentContext().getRequest().getRequestURI();
        String contextPath = RequestContext.getCurrentContext().getRequest().getContextPath();

        // Nếu URI yêu cầu không bắt đầu bằng đường dẫn của các endpoint được cấp phép, chặn yêu cầu
        for (Route route : routeLocator.getRoutes()) {
            String serviceUrl = contextPath + route.getFullPath();
            String serviceName = route.getId();

            // Nếu route này tương ứng với URI yêu cầu hiện tại
            // Cắt chuỗi để bỏ "**" ở cuối URL của route
            if (requestUri.startsWith(serviceUrl.substring(0, serviceUrl.length() - 2))) {
                return !isAuthorizedRequest(serviceUrl, serviceName, requestUri);
            }
        }
        return true;
    }

    private boolean isAuthorizedRequest(String serviceUrl, String serviceName, String requestUri) {
        Map<String, List<String>> authorizedMicroservicesEndpoints = jHipsterProperties.getGateway()
            .getAuthorizedMicroservicesEndpoints();

        if (authorizedMicroservicesEndpoints.get(serviceName) == null) {
            log.debug("Access Control: denying access for {}, as no access control policy has been set up for " +
                "service: {}", requestUri, serviceName);
            return false;
        } else {
            String normalizedUri = java.net.URI.create(requestUri).normalize().getPath();
            if (normalizedUri == null) {
                return false;
            }
            List<String> authorizedEndpoints = authorizedMicroservicesEndpoints.get(serviceName);
            String baseServiceUrl = serviceUrl.endsWith("/**")
                ? serviceUrl.substring(0, serviceUrl.length() - 3)
                : serviceUrl;

            // Duyệt qua các endpoint được cấp phép để kiểm tra URI yêu cầu có khớp không
            for (String endpoint : authorizedEndpoints) {
                String gatewayEndpoint = baseServiceUrl + endpoint;
                if (normalizedUri.equals(gatewayEndpoint) || normalizedUri.startsWith(gatewayEndpoint + "/")) {
                    log.debug("Access Control: allowing access for {}, as it matches the following authorized " +
                        "microservice endpoint: {}", normalizedUri, gatewayEndpoint);
                    return true;
                }
            }
        }
        return false;
    }

    @Override
    public Object run() {
        RequestContext ctx = RequestContext.getCurrentContext();
        ctx.setResponseStatusCode(HttpStatus.FORBIDDEN.value());
        ctx.setSendZuulResponse(false);
        log.debug("Access Control: filtered unauthorized access on endpoint {}", ctx.getRequest().getRequestURI());
        return null;
    }
}
