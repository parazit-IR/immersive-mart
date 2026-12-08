package com.immersivemart.payment;

import org.springframework.stereotype.Component;
import java.util.UUID;

@Component
public class SimulatedPaymentProvider implements PaymentGateway {

    public static final String PROVIDER_NAME = "SIMULATED_GATEWAY";

    @Override
    public PaymentAuthorizationResult authorizeAndCapture(PaymentChargeRequest request) {
        if ("DECLINE_TEST".equalsIgnoreCase(request.paymentToken())) {
            return new PaymentAuthorizationResult(
                    false,
                    PROVIDER_NAME,
                    "SIM-DEC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(),
                    "DECLINED",
                    "Simulated payment provider declined the transaction (test token)."
            );
        }
        String ref = "SIM-PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return new PaymentAuthorizationResult(
                true,
                PROVIDER_NAME,
                ref,
                "CAPTURED",
                null
        );
    }
}
