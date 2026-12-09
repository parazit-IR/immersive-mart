package com.immersivemart.order;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class CheckoutDtos {
    private CheckoutDtos() {}

    /**
     * Intentionally contains ZERO client-submitted price, discount, or total fields:
     * all monetary figures are computed exclusively on the server from PostgreSQL records.
     */
    public record CheckoutRequestDto(
            @NotBlank @Size(max = 128) String sessionToken,
            @NotBlank @Size(max = 160) String customerName,
            @NotBlank @Email @Size(max = 180) String customerEmail,
            @NotBlank @Size(max = 48) String customerPhone,
            @NotBlank @Size(max = 200) String shippingStreet,
            @NotBlank @Size(max = 120) String shippingCity,
            @NotBlank @Size(max = 32) String shippingPostalCode,
            @NotBlank @Size(max = 100) String shippingCountry,
            @NotBlank @Pattern(regexp = "STANDARD|EXPRESS|PICKUP") String deliveryMethod,
            @NotBlank @Pattern(regexp = "CARD|DIGITAL_WALLET") String paymentMethod,
            @NotBlank @Size(max = 160) String cardHolderName,
            @NotBlank @Pattern(regexp = "\\d{4}") String cardLastFour,
            @Size(max = 64) String paymentToken
    ) {}

    public record OrderLineItemDto(
            String sku,
            String productName,
            int quantity,
            BigDecimal unitPrice,
            BigDecimal discountPercent,
            BigDecimal lineTotal
    ) {}

    public record OrderConfirmationDto(
            String orderReference,
            String orderStatus,
            String paymentStatus,
            String paymentProvider,
            String paymentReference,
            String customerName,
            String customerEmail,
            String shippingAddress,
            String deliveryMethod,
            BigDecimal subtotalAmount,
            BigDecimal discountAmount,
            BigDecimal deliveryFee,
            BigDecimal totalAmount,
            Instant createdAt,
            List<OrderLineItemDto> items
    ) {}
}
