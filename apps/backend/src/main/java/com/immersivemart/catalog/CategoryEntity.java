package com.immersivemart.catalog;

import jakarta.persistence.*;

@Entity
@Table(name = "categories")
public class CategoryEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String slug;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "department_zone", nullable = false, length = 120)
    private String departmentZone;

    @Column(name = "aisle_label", nullable = false, length = 120)
    private String aisleLabel;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "accent_color", nullable = false, length = 16)
    private String accentColor;

    public Long getId() { return id; }
    public String getSlug() { return slug; }
    public String getName() { return name; }
    public String getDepartmentZone() { return departmentZone; }
    public String getAisleLabel() { return aisleLabel; }
    public int getDisplayOrder() { return displayOrder; }
    public String getAccentColor() { return accentColor; }
}
