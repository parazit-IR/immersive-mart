package com.immersivemart.cart;

import com.immersivemart.catalog.CatalogDtos;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;
import java.util.List;

public final class CartDtos {
    private CartDtos() {}

    public record AddCartItemRequest(
            @NotBlank String sku,
            @Min(1) @Max(99) int quantity
    ) {}

    public record UpdateCartItemRequest(
            @Min(0) @Max(99) int quantity
    ) {}

    public record CartItemDto(
            String sku,
            String name,
            String brand,
            String categoryName,
            BigDecimal unitPrice,
            BigDecimal discountPercent,
            BigDecimal effectiveUnitPrice,
            int quantity,
            BigDecimal lineSubtotal,
            BigDecimal lineDiscount,
            BigDecimal lineTotal,
            String imageUrl,
            String archetype,
            String packageColorHex,
            String accentColorHex,
            String textureUrl,
            CatalogDtos.DimensionsDto dimensionsCm,
            int availableStock,
            String aisleLabel
    ) {}

    public record CartResponseDto(
            String sessionToken,
            List<CartItemDto> items,
            int totalItems,
            BigDecimal subtotalAmount,
            BigDecimal discountAmount,
            BigDecimal totalAmount
    ) {}
}
