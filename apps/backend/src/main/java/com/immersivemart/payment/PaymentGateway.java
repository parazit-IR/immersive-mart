package com.immersivemart.payment;

import java.math.BigDecimal;

/**
 * Extensible payment provider interface allowing commercial gateways (Stripe, Adyen, etc.)
 * to replace SimulatedPaymentProvider without changing checkout orchestration.
 */
public interface PaymentGateway {

    record PaymentChargeRequest(
            String orderReference,
            BigDecimal amount,
            String currency,
            String paymentMethod,
            String cardHolderName,
            String cardLastFour,
            String paymentToken
    ) {}

    record PaymentAuthorizationResult(
            boolean approved,
            String providerName,
            String paymentReference,
            String status,
            String failureMessage
    ) {}

    PaymentAuthorizationResult authorizeAndCapture(PaymentChargeRequest request);
}
