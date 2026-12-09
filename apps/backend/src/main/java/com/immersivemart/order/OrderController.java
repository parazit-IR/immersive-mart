package com.immersivemart.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@Validated
@RestController
@RequestMapping("/api/v1")
public class OrderController {

    private final CheckoutService checkoutService;

    public OrderController(CheckoutService checkoutService) {
        this.checkoutService = checkoutService;
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutDtos.OrderConfirmationDto checkout(
            @RequestHeader("Idempotency-Key") @Size(min = 8, max = 128) String idempotencyKey,
            @Valid @RequestBody CheckoutDtos.CheckoutRequestDto request
    ) {
        return checkoutService.checkout(idempotencyKey, request);
    }

    @GetMapping("/orders/{orderReference}")
    public CheckoutDtos.OrderConfirmationDto getOrder(
            @PathVariable @Size(max = 32) String orderReference,
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken,
            Authentication authentication
    ) {
        boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return checkoutService.getOrder(orderReference, sessionToken, isAdmin);
    }
}
