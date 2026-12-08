package com.immersivemart.catalog;

import jakarta.persistence.*;

@Entity
@Table(name = "shelf_placements")
public class ShelfPlacementEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "product_id", nullable = false, unique = true)
    private ProductEntity product;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "fixture_id", nullable = false)
    private StoreFixtureEntity fixture;

    @Column(nullable = false, length = 16)
    private String side;

    @Column(name = "shelf_level", nullable = false)
    private int shelfLevel;

    @Column(name = "slot_index", nullable = false)
    private int slotIndex;

    @Column(nullable = false)
    private int facings;

    @Column(name = "depth_count", nullable = false)
    private int depthCount;

    public Long getId() { return id; }
    public ProductEntity getProduct() { return product; }
    public void setProduct(ProductEntity product) { this.product = product; }
    public StoreFixtureEntity getFixture() { return fixture; }
    public void setFixture(StoreFixtureEntity fixture) { this.fixture = fixture; }
    public String getSide() { return side; }
    public void setSide(String side) { this.side = side; }
    public int getShelfLevel() { return shelfLevel; }
    public void setShelfLevel(int shelfLevel) { this.shelfLevel = shelfLevel; }
    public int getSlotIndex() { return slotIndex; }
    public void setSlotIndex(int slotIndex) { this.slotIndex = slotIndex; }
    public int getFacings() { return facings; }
    public void setFacings(int facings) { this.facings = facings; }
    public int getDepthCount() { return depthCount; }
    public void setDepthCount(int depthCount) { this.depthCount = depthCount; }
}
