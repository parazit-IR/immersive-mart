package com.immersivemart.order;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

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
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CheckoutDtos.CheckoutRequestDto request
    ) {
        return checkoutService.checkout(idempotencyKey, request);
    }

    @GetMapping("/orders/{orderReference}")
    public CheckoutDtos.OrderConfirmationDto getOrder(@PathVariable String orderReference) {
        return checkoutService.getOrder(orderReference);
    }
}
