package com.immersivemart.catalog;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "products")
public class ProductEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String sku;

    @Column(nullable = false, length = 180)
    private String name;

    @Column(nullable = false, length = 120)
    private String brand;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private CategoryEntity category;

    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "discount_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal discountPercent;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "weight_volume", nullable = false, length = 64)
    private String weightVolume;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String ingredients;

    @Column(name = "image_url", nullable = false)
    private String imageUrl;

    @Column(name = "model_url", nullable = false)
    private String modelUrl;

    @Column(name = "texture_url", nullable = false)
    private String textureUrl;

    @Column(nullable = false, length = 64)
    private String archetype;

    @Column(name = "package_color_hex", nullable = false, length = 16)
    private String packageColorHex;

    @Column(name = "accent_color_hex", nullable = false, length = 16)
    private String accentColorHex;

    @Column(name = "dim_width_cm", nullable = false, precision = 6, scale = 2)
    private BigDecimal dimWidthCm;

    @Column(name = "dim_height_cm", nullable = false, precision = 6, scale = 2)
    private BigDecimal dimHeightCm;

    @Column(name = "dim_depth_cm", nullable = false, precision = 6, scale = 2)
    private BigDecimal dimDepthCm;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }
    public CategoryEntity getCategory() { return category; }
    public void setCategory(CategoryEntity category) { this.category = category; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public BigDecimal getDiscountPercent() { return discountPercent; }
    public void setDiscountPercent(BigDecimal discountPercent) { this.discountPercent = discountPercent; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getWeightVolume() { return weightVolume; }
    public void setWeightVolume(String weightVolume) { this.weightVolume = weightVolume; }
    public String getIngredients() { return ingredients; }
    public void setIngredients(String ingredients) { this.ingredients = ingredients; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getModelUrl() { return modelUrl; }
    public void setModelUrl(String modelUrl) { this.modelUrl = modelUrl; }
    public String getTextureUrl() { return textureUrl; }
    public void setTextureUrl(String textureUrl) { this.textureUrl = textureUrl; }
    public String getArchetype() { return archetype; }
    public void setArchetype(String archetype) { this.archetype = archetype; }
    public String getPackageColorHex() { return packageColorHex; }
    public void setPackageColorHex(String packageColorHex) { this.packageColorHex = packageColorHex; }
    public String getAccentColorHex() { return accentColorHex; }
    public void setAccentColorHex(String accentColorHex) { this.accentColorHex = accentColorHex; }
    public BigDecimal getDimWidthCm() { return dimWidthCm; }
    public void setDimWidthCm(BigDecimal dimWidthCm) { this.dimWidthCm = dimWidthCm; }
    public BigDecimal getDimHeightCm() { return dimHeightCm; }
    public void setDimHeightCm(BigDecimal dimHeightCm) { this.dimHeightCm = dimHeightCm; }
    public BigDecimal getDimDepthCm() { return dimDepthCm; }
    public void setDimDepthCm(BigDecimal dimDepthCm) { this.dimDepthCm = dimDepthCm; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
