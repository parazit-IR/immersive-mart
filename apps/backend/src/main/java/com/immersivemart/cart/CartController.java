package com.immersivemart.cart;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/carts/{sessionToken}")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartDtos.CartResponseDto getCart(@PathVariable String sessionToken) {
        return cartService.getCart(sessionToken);
    }

    @PostMapping("/items")
    public CartDtos.CartResponseDto addItem(
            @PathVariable String sessionToken,
            @Valid @RequestBody CartDtos.AddCartItemRequest request
    ) {
        return cartService.addItem(sessionToken, request.sku(), request.quantity());
    }

    @PatchMapping("/items/{sku}")
    public CartDtos.CartResponseDto updateItem(
            @PathVariable String sessionToken,
            @PathVariable String sku,
            @Valid @RequestBody CartDtos.UpdateCartItemRequest request
    ) {
        return cartService.updateItem(sessionToken, sku, request.quantity());
    }

    @DeleteMapping("/items/{sku}")
    public CartDtos.CartResponseDto removeItem(
            @PathVariable String sessionToken,
            @PathVariable String sku
    ) {
        return cartService.removeItem(sessionToken, sku);
    }

    @DeleteMapping
    public CartDtos.CartResponseDto clearCart(@PathVariable String sessionToken) {
        return cartService.clearCart(sessionToken);
    }
}
