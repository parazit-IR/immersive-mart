package com.immersivemart.catalog;

import java.math.BigDecimal;
import java.util.List;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record CategoryDto(
            Long id,
            String slug,
            String name,
            String departmentZone,
            String aisleLabel,
            int displayOrder,
            String accentColor
    ) {}

    public record DimensionsDto(
            BigDecimal width,
            BigDecimal height,
            BigDecimal depth
    ) {}

    public record ProductDto(
            Long id,
            String sku,
            String name,
            String brand,
            String categorySlug,
            String categoryName,
            BigDecimal unitPrice,
            BigDecimal discountPercent,
            BigDecimal effectivePrice,
            String description,
            String weightVolume,
            String ingredients,
            boolean available,
            int inventoryQuantity,
            String imageUrl,
            String modelUrl,
            String textureUrl,
            String archetype,
            String packageColorHex,
            String accentColorHex,
            DimensionsDto dimensionsCm,
            String aisleLabel,
            String fixtureCode,
            int shelfLevel
    ) {}

    public record StoreFixtureDto(
            String fixtureCode,
            String fixtureType,
            String zoneName,
            int aisleNumber,
            BigDecimal posX,
            BigDecimal posY,
            BigDecimal posZ,
            BigDecimal rotY,
            BigDecimal widthM,
            BigDecimal heightM,
            BigDecimal depthM
    ) {}

    public record ShelfPlacementDto(
            Long id,
            String sku,
            String fixtureCode,
            String side,
            int shelfLevel,
            int slotIndex,
            int facings,
            int depthCount
    ) {}

    public record StoreLayoutDto(
            List<CategoryDto> categories,
            List<StoreFixtureDto> fixtures,
            List<ShelfPlacementDto> placements,
            List<ProductDto> products
    ) {}
}
