package com.immersivemart.catalog;

import com.immersivemart.common.ResourceNotFoundException;
import com.immersivemart.inventory.InventoryEntity;
import com.immersivemart.inventory.InventoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CatalogService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final StoreFixtureRepository fixtureRepository;
    private final ShelfPlacementRepository placementRepository;
    private final InventoryRepository inventoryRepository;

    public CatalogService(
            CategoryRepository categoryRepository,
            ProductRepository productRepository,
            StoreFixtureRepository fixtureRepository,
            ShelfPlacementRepository placementRepository,
            InventoryRepository inventoryRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.fixtureRepository = fixtureRepository;
        this.placementRepository = placementRepository;
        this.inventoryRepository = inventoryRepository;
    }

    public static BigDecimal computeEffectivePrice(BigDecimal unitPrice, BigDecimal discountPercent) {
        BigDecimal clamped = discountPercent == null ? BigDecimal.ZERO : discountPercent.max(BigDecimal.ZERO).min(BigDecimal.valueOf(100));
        BigDecimal discount = unitPrice.multiply(clamped)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        return unitPrice.subtract(discount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.CategoryDto> listCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(c -> new CatalogDtos.CategoryDto(
                        c.getId(), c.getSlug(), c.getName(), c.getDepartmentZone(),
                        c.getAisleLabel(), c.getDisplayOrder(), c.getAccentColor()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.ProductDto> listProducts(
            String q,
            String categorySlug,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean inStockOnly,
            Boolean discountedOnly,
            String sort
    ) {
        Map<Long, InventoryEntity> invMap = inventoryRepository.findAll().stream()
                .collect(Collectors.toMap(InventoryEntity::getProductId, Function.identity()));
        Map<Long, ShelfPlacementEntity> placementMap = placementRepository.findAll().stream()
                .collect(Collectors.toMap(sp -> sp.getProduct().getId(), Function.identity()));

        String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        List<CatalogDtos.ProductDto> results = productRepository.findAllByOrderByIdAsc().stream()
                .map(p -> toDto(p, invMap.get(p.getId()), placementMap.get(p.getId())))
                .filter(dto -> categorySlug == null || categorySlug.isBlank() || dto.categorySlug().equalsIgnoreCase(categorySlug))
                .filter(dto -> minPrice == null || dto.effectivePrice().compareTo(minPrice) >= 0)
                .filter(dto -> maxPrice == null || dto.effectivePrice().compareTo(maxPrice) <= 0)
                .filter(dto -> !Boolean.TRUE.equals(inStockOnly) || (dto.available() && dto.inventoryQuantity() > 0))
                .filter(dto -> !Boolean.TRUE.equals(discountedOnly) || dto.discountPercent().compareTo(BigDecimal.ZERO) > 0)
                .filter(dto -> query.isEmpty()
                        || dto.name().toLowerCase(Locale.ROOT).contains(query)
                        || dto.brand().toLowerCase(Locale.ROOT).contains(query)
                        || dto.sku().toLowerCase(Locale.ROOT).contains(query)
                        || dto.categoryName().toLowerCase(Locale.ROOT).contains(query)
                        || dto.description().toLowerCase(Locale.ROOT).contains(query))
                .collect(Collectors.toCollection(ArrayList::new));

        if ("price-asc".equalsIgnoreCase(sort)) {
            results.sort(Comparator.comparing(CatalogDtos.ProductDto::effectivePrice));
        } else if ("price-desc".equalsIgnoreCase(sort)) {
            results.sort(Comparator.comparing(CatalogDtos.ProductDto::effectivePrice).reversed());
        } else if ("discount".equalsIgnoreCase(sort)) {
            results.sort(Comparator.comparing(CatalogDtos.ProductDto::discountPercent).reversed());
        } else if ("name".equalsIgnoreCase(sort)) {
            results.sort(Comparator.comparing(CatalogDtos.ProductDto::name));
        }
        return results;
    }

    @Transactional(readOnly = true)
    public CatalogDtos.ProductDto getProductBySku(String sku) {
        ProductEntity p = productRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found for SKU: " + sku));
        InventoryEntity inv = inventoryRepository.findById(p.getId()).orElse(null);
        ShelfPlacementEntity pl = placementRepository.findByProductId(p.getId()).orElse(null);
        return toDto(p, inv, pl);
    }

    @Transactional(readOnly = true)
    public CatalogDtos.StoreLayoutDto getStoreLayout() {
        List<CatalogDtos.CategoryDto> categories = listCategories();
        List<CatalogDtos.StoreFixtureDto> fixtures = fixtureRepository.findAllByOrderByIdAsc().stream()
                .map(f -> new CatalogDtos.StoreFixtureDto(
                        f.getFixtureCode(), f.getFixtureType(), f.getZoneName(), f.getAisleNumber(),
                        f.getPosX(), f.getPosY(), f.getPosZ(), f.getRotY(),
                        f.getWidthM(), f.getHeightM(), f.getDepthM()))
                .toList();
        List<CatalogDtos.ShelfPlacementDto> placements = placementRepository.findAllByOrderByIdAsc().stream()
                .map(sp -> new CatalogDtos.ShelfPlacementDto(
                        sp.getId(), sp.getProduct().getSku(), sp.getFixture().getFixtureCode(),
                        sp.getSide(), sp.getShelfLevel(), sp.getSlotIndex(), sp.getFacings(), sp.getDepthCount()))
                .toList();
        List<CatalogDtos.ProductDto> products = listProducts(null, null, null, null, false, false, null);
        return new CatalogDtos.StoreLayoutDto(categories, fixtures, placements, products);
    }

    public CatalogDtos.ProductDto toDto(ProductEntity p, InventoryEntity inv, ShelfPlacementEntity pl) {
        int qty = inv == null ? 0 : Math.max(0, inv.getQuantityOnHand() - inv.getReservedQuantity());
        boolean available = p.isActive() && qty > 0;
        BigDecimal effectivePrice = computeEffectivePrice(p.getUnitPrice(), p.getDiscountPercent());
        return new CatalogDtos.ProductDto(
                p.getId(),
                p.getSku(),
                p.getName(),
                p.getBrand(),
                p.getCategory().getSlug(),
                p.getCategory().getName(),
                p.getUnitPrice(),
                p.getDiscountPercent(),
                effectivePrice,
                p.getDescription(),
                p.getWeightVolume(),
                p.getIngredients(),
                available,
                qty,
                p.getImageUrl(),
                p.getModelUrl(),
                p.getTextureUrl(),
                p.getArchetype(),
                p.getPackageColorHex(),
                p.getAccentColorHex(),
                new CatalogDtos.DimensionsDto(p.getDimWidthCm(), p.getDimHeightCm(), p.getDimDepthCm()),
                p.getCategory().getAisleLabel(),
                pl != null ? pl.getFixture().getFixtureCode() : "GON-1",
                pl != null ? pl.getShelfLevel() : 1
        );
    }
}
