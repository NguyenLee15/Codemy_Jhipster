package com.codemy.course.module.order.security;

import com.codemy.course.config.ApplicationProperties;
import com.codemy.course.module.order.service.dto.PaymentCallbackRequest;
import com.codemy.course.module.shared.exception.DomainAlertException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PaymentWebhookVerifierTest {

    @Test
    void should_accept_when_hmacSignatureMatches() {
        ApplicationProperties props = new ApplicationProperties();
        props.getPayment().setWebhookSecret("test-webhook-secret");
        PaymentWebhookVerifier verifier = new PaymentWebhookVerifier(props);

        PaymentCallbackRequest req = new PaymentCallbackRequest();
        req.setOrderCode("ORD-1");
        req.setIdempotencyKey("IDEMP-1");
        req.setTransactionCode("TX-1");
        req.setAmount(new BigDecimal("100.00"));

        String sig = verifier.computeSignature(req, "test-webhook-secret");

        assertThatCode(() -> verifier.verify(req, sig)).doesNotThrowAnyException();
    }

    @Test
    void should_reject_when_secretMissingOrSignatureInvalid() {
        ApplicationProperties props = new ApplicationProperties();
        PaymentWebhookVerifier verifier = new PaymentWebhookVerifier(props);

        PaymentCallbackRequest req = new PaymentCallbackRequest();
        req.setOrderCode("ORD-1");

        assertThatThrownBy(() -> verifier.verify(req, "any"))
            .isInstanceOf(DomainAlertException.class);

        props.getPayment().setWebhookSecret("test-webhook-secret");
        assertThatThrownBy(() -> verifier.verify(req, "wrong-signature"))
            .isInstanceOf(DomainAlertException.class);
    }
}
