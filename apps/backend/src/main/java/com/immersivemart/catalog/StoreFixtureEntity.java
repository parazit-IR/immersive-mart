package com.immersivemart.catalog;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "store_fixtures")
public class StoreFixtureEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "fixture_code", nullable = false, unique = true, length = 32)
    private String fixtureCode;

    @Column(name = "fixture_type", nullable = false, length = 32)
    private String fixtureType;

    @Column(name = "zone_name", nullable = false, length = 120)
    private String zoneName;

    @Column(name = "aisle_number", nullable = false)
    private int aisleNumber;

    @Column(name = "pos_x", nullable = false, precision = 8, scale = 3)
    private BigDecimal posX;

    @Column(name = "pos_y", nullable = false, precision = 8, scale = 3)
    private BigDecimal posY;

    @Column(name = "pos_z", nullable = false, precision = 8, scale = 3)
    private BigDecimal posZ;

    @Column(name = "rot_y", nullable = false, precision = 8, scale = 4)
    private BigDecimal rotY;

    @Column(name = "width_m", nullable = false, precision = 8, scale = 3)
    private BigDecimal widthM;

    @Column(name = "height_m", nullable = false, precision = 8, scale = 3)
    private BigDecimal heightM;

    @Column(name = "depth_m", nullable = false, precision = 8, scale = 3)
    private BigDecimal depthM;

    public Long getId() { return id; }
    public String getFixtureCode() { return fixtureCode; }
    public String getFixtureType() { return fixtureType; }
    public String getZoneName() { return zoneName; }
    public int getAisleNumber() { return aisleNumber; }
    public BigDecimal getPosX() { return posX; }
    public BigDecimal getPosY() { return posY; }
    public BigDecimal getPosZ() { return posZ; }
    public BigDecimal getRotY() { return rotY; }
    public BigDecimal getWidthM() { return widthM; }
    public BigDecimal getHeightM() { return heightM; }
    public BigDecimal getDepthM() { return depthM; }
}
