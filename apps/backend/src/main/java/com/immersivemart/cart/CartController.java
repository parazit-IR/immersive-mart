package com.immersivemart.cart;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@Validated
@RestController
@RequestMapping("/api/v1/carts/{sessionToken}")
public class CartController {

    private static final String TOKEN_REGEX = "^[A-Za-z0-9_-]{8,128}$";
    private static final String SKU_REGEX = "^[A-Za-z0-9_-]{3,64}$";

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartDtos.CartResponseDto getCart(
            @PathVariable @Pattern(regexp = TOKEN_REGEX) String sessionToken
    ) {
        return cartService.getCart(sessionToken);
    }

    @PostMapping("/items")
    public CartDtos.CartResponseDto addItem(
            @PathVariable @Pattern(regexp = TOKEN_REGEX) String sessionToken,
            @Valid @RequestBody CartDtos.AddCartItemRequest request
    ) {
        return cartService.addItem(sessionToken, request.sku(), request.quantity());
    }

    @PatchMapping("/items/{sku}")
    public CartDtos.CartResponseDto updateItem(
            @PathVariable @Pattern(regexp = TOKEN_REGEX) String sessionToken,
            @PathVariable @Size(max = 64) @Pattern(regexp = SKU_REGEX) String sku,
            @Valid @RequestBody CartDtos.UpdateCartItemRequest request
    ) {
        return cartService.updateItem(sessionToken, sku, request.quantity());
    }

    @DeleteMapping("/items/{sku}")
    public CartDtos.CartResponseDto removeItem(
            @PathVariable @Pattern(regexp = TOKEN_REGEX) String sessionToken,
            @PathVariable @Size(max = 64) @Pattern(regexp = SKU_REGEX) String sku
    ) {
        return cartService.removeItem(sessionToken, sku);
    }

    @DeleteMapping
    public CartDtos.CartResponseDto clearCart(
            @PathVariable @Pattern(regexp = TOKEN_REGEX) String sessionToken
    ) {
        return cartService.clearCart(sessionToken);
    }
}
