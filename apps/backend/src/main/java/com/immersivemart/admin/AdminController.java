package com.immersivemart.admin;

import com.immersivemart.catalog.*;
import com.immersivemart.common.BusinessRuleException;
import com.immersivemart.common.ResourceNotFoundException;
import com.immersivemart.inventory.InventoryEntity;
import com.immersivemart.inventory.InventoryRepository;
import com.immersivemart.inventory.InventoryService;
import com.immersivemart.order.CheckoutDtos;
import com.immersivemart.order.CheckoutService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    public record UpdateProductRequest(
            @NotBlank @Size(max = 180) String name,
            @NotBlank @Size(max = 120) String brand,
            @NotNull @DecimalMin("0.01") @DecimalMax("9999.99") BigDecimal unitPrice,
            @NotNull @DecimalMin("0.00") @DecimalMax("95.00") BigDecimal discountPercent,
            @NotBlank String description,
            boolean active
    ) {}

    public record CreateProductRequest(
            @NotBlank @Size(max = 64) String sku,
            @NotBlank @Size(max = 180) String name,
            @NotBlank @Size(max = 120) String brand,
            @NotBlank @Size(max = 64) String categorySlug,
            @NotNull @DecimalMin("0.01") @DecimalMax("9999.99") BigDecimal unitPrice,
            @NotNull @DecimalMin("0.00") @DecimalMax("95.00") BigDecimal discountPercent,
            @NotBlank @Size(max = 2000) String description,
            @NotBlank @Size(max = 64) String weightVolume,
            @NotBlank @Size(max = 2000) String ingredients,
            @NotBlank @Pattern(regexp = "^(milk_gable_carton|glass_bottle_tall|beverage_can_sleek|cereal_box_beveled|yogurt_tub_lidded|jar_glass_lidded|standup_pouch|egg_carton_molded|cheese_butter_block|produce_round|produce_bunch|bakery_loaf)$") String archetype,
            @NotBlank @Pattern(regexp = "^#[0-9a-fA-F]{6}$") String packageColorHex,
            @NotBlank @Pattern(regexp = "^#[0-9a-fA-F]{6}$") String accentColorHex,
            @Min(0) @Max(100000) int inventoryQuantity
    ) {}

    public record UpdateInventoryRequest(@Min(0) @Max(100000) int quantityOnHand) {}

    public record UpdatePlacementRequest(
            @NotBlank String sku,
            @NotBlank String fixtureCode,
            @NotBlank @Pattern(regexp = "left|right|front") String side,
            @Min(0) @Max(4) int shelfLevel,
            @Min(0) @Max(5) int slotIndex,
            @Min(1) @Max(10) int facings,
            @Min(1) @Max(8) int depthCount
    ) {}

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final InventoryRepository inventoryRepository;
    private final StoreFixtureRepository fixtureRepository;
    private final ShelfPlacementRepository placementRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final CatalogService catalogService;
    private final InventoryService inventoryService;
    private final CheckoutService checkoutService;

    public AdminController(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            InventoryRepository inventoryRepository,
            StoreFixtureRepository fixtureRepository,
            ShelfPlacementRepository placementRepository,
            AdminAuditLogRepository auditLogRepository,
            CatalogService catalogService,
            InventoryService inventoryService,
            CheckoutService checkoutService
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.inventoryRepository = inventoryRepository;
        this.fixtureRepository = fixtureRepository;
        this.placementRepository = placementRepository;
        this.auditLogRepository = auditLogRepository;
        this.catalogService = catalogService;
        this.inventoryService = inventoryService;
        this.checkoutService = checkoutService;
    }

    @GetMapping("/me")
    public Map<String, Object> me(Authentication auth) {
        return Map.of("authenticated", true, "username", auth.getName());
    }

    @GetMapping("/orders")
    public List<CheckoutDtos.OrderConfirmationDto> listOrders() {
        return checkoutService.listAllOrders();
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public CatalogDtos.ProductDto createProduct(
            @Valid @RequestBody CreateProductRequest req,
            Authentication auth
    ) {
        if (productRepository.findBySku(req.sku()).isPresent()) {
            throw new BusinessRuleException("SKU already exists: " + req.sku(), HttpStatus.CONFLICT);
        }
        CategoryEntity category = categoryRepository.findBySlug(req.categorySlug())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + req.categorySlug()));

        ProductEntity p = new ProductEntity();
        p.setSku(req.sku().trim());
        p.setName(req.name().trim());
        p.setBrand(req.brand().trim());
        p.setCategory(category);
        p.setUnitPrice(req.unitPrice());
        p.setDiscountPercent(req.discountPercent());
        p.setDescription(req.description().trim());
        p.setWeightVolume(req.weightVolume().trim());
        p.setIngredients(req.ingredients().trim());
        p.setArchetype(req.archetype().trim());
        p.setImageUrl("/assets/textures/products/PNT-PAS-019.png");
        p.setTextureUrl("/assets/textures/products/PNT-PAS-019.png");
        p.setModelUrl("/assets/models/products/" + req.archetype().trim() + ".glb");
        p.setPackageColorHex(req.packageColorHex());
        p.setAccentColorHex(req.accentColorHex());
        p.setDimWidthCm(new BigDecimal("12.0"));
        p.setDimHeightCm(new BigDecimal("18.0"));
        p.setDimDepthCm(new BigDecimal("8.0"));
        p.setActive(true);
        ProductEntity saved = productRepository.save(p);

        InventoryEntity inv = new InventoryEntity();
        inv.setProductId(saved.getId());
        inv.setQuantityOnHand(req.inventoryQuantity());
        inv.setReservedQuantity(0);
        inventoryRepository.save(inv);

        auditLogRepository.save(new AdminAuditLogEntity(
                auth.getName(), "CREATE_PRODUCT", "PRODUCT", saved.getSku(), "price=" + saved.getUnitPrice()));
        return catalogService.getProductBySku(saved.getSku());
    }

    @PutMapping("/products/{sku}")
    @Transactional
    public CatalogDtos.ProductDto updateProduct(
            @PathVariable String sku,
            @Valid @RequestBody UpdateProductRequest req,
            Authentication auth
    ) {
        ProductEntity p = productRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + sku));
        p.setName(req.name().trim());
        p.setBrand(req.brand().trim());
        p.setUnitPrice(req.unitPrice());
        p.setDiscountPercent(req.discountPercent());
        p.setDescription(req.description().trim());
        p.setActive(req.active());
        p.setUpdatedAt(Instant.now());
        productRepository.save(p);

        auditLogRepository.save(new AdminAuditLogEntity(
                auth.getName(), "UPDATE_PRODUCT", "PRODUCT", sku,
                "price=" + req.unitPrice() + ", discount=" + req.discountPercent() + ", active=" + req.active()));
        return catalogService.getProductBySku(sku);
    }

    @PutMapping("/inventory/{sku}")
    @Transactional
    public InventoryService.InventoryStatusDto updateInventory(
            @PathVariable String sku,
            @Valid @RequestBody UpdateInventoryRequest req,
            Authentication auth
    ) {
        InventoryService.InventoryStatusDto res = inventoryService.updateStock(sku, req.quantityOnHand());
        auditLogRepository.save(new AdminAuditLogEntity(
                auth.getName(), "UPDATE_INVENTORY", "INVENTORY", sku, "qty=" + req.quantityOnHand()));
        return res;
    }

    @PutMapping("/placements")
    @Transactional
    public CatalogDtos.ShelfPlacementDto updatePlacement(
            @Valid @RequestBody UpdatePlacementRequest req,
            Authentication auth
    ) {
        ProductEntity product = productRepository.findBySku(req.sku())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + req.sku()));
        StoreFixtureEntity fixture = fixtureRepository.findByFixtureCode(req.fixtureCode())
                .orElseThrow(() -> new ResourceNotFoundException("Fixture not found: " + req.fixtureCode()));

        ShelfPlacementEntity placement = placementRepository.findByProductId(product.getId())
                .orElseGet(() -> {
                    ShelfPlacementEntity sp = new ShelfPlacementEntity();
                    sp.setProduct(product);
                    return sp;
                });
        placement.setFixture(fixture);
        placement.setSide(req.side());
        placement.setShelfLevel(req.shelfLevel());
        placement.setSlotIndex(req.slotIndex());
        placement.setFacings(req.facings());
        placement.setDepthCount(req.depthCount());
        ShelfPlacementEntity saved = placementRepository.save(placement);

        auditLogRepository.save(new AdminAuditLogEntity(
                auth.getName(), "UPDATE_PLACEMENT", "SHELF_PLACEMENT", req.sku(),
                "fixture=" + req.fixtureCode() + ", level=" + req.shelfLevel() + ", slot=" + req.slotIndex()));

        return new CatalogDtos.ShelfPlacementDto(
                saved.getId(), product.getSku(), fixture.getFixtureCode(),
                saved.getSide(), saved.getShelfLevel(), saved.getSlotIndex(), saved.getFacings(), saved.getDepthCount());
    }
}
