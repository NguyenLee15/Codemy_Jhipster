package com.codemy.gateway.web.rest.errors;

import io.github.jhipster.config.JHipsterConstants;
import org.springframework.boot.web.servlet.error.ErrorAttributes;
import org.springframework.boot.web.servlet.error.ErrorController;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.ServletWebRequest;

import javax.servlet.http.HttpServletRequest;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Custom ErrorController trả về JSON chuẩn RFC 7807 khi Zuul proxy hoặc servlet container gặp lỗi.
 */
@RestController
public class GatewayErrorController implements ErrorController {

    private static final String ERROR_PATH = "/error";

    private final ErrorAttributes errorAttributes;
    private final Environment env;

    public GatewayErrorController(ErrorAttributes errorAttributes, Environment env) {
        this.errorAttributes = errorAttributes;
        this.env = env;
    }

    @Override
    public String getErrorPath() {
        return ERROR_PATH;
    }

    @RequestMapping(value = ERROR_PATH, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> handleError(HttpServletRequest request) {
        ServletWebRequest webRequest = new ServletWebRequest(request);
        Map<String, Object> attrs = errorAttributes.getErrorAttributes(webRequest, false);

        int statusCode = attrs.get("status") instanceof Number
            ? ((Number) attrs.get("status")).intValue()
            : HttpStatus.INTERNAL_SERVER_ERROR.value();
        HttpStatus httpStatus = HttpStatus.resolve(statusCode);
        if (httpStatus == null) {
            httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
        }

        boolean isProd = Arrays.asList(env.getActiveProfiles()).contains(JHipsterConstants.SPRING_PROFILE_PRODUCTION);
        String rawMessage = attrs.get("message") != null ? String.valueOf(attrs.get("message")) : httpStatus.getReasonPhrase();
        String detail = (isProd && statusCode >= 500)
            ? "Dịch vụ tạm thời gián đoạn. Vui lòng thử lại sau."
            : rawMessage;

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", ErrorConstants.DEFAULT_TYPE.toString());
        body.put("title", httpStatus.getReasonPhrase());
        body.put("status", statusCode);
        body.put("detail", detail);
        body.put("path", attrs.get("path") != null ? attrs.get("path") : "");
        body.put("message", "error.http." + statusCode);

        return ResponseEntity.status(httpStatus).contentType(MediaType.APPLICATION_PROBLEM_JSON).body(body);
    }
}
