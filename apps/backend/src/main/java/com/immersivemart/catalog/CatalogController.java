package com.immersivemart.catalog;

import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/categories")
    public List<CatalogDtos.CategoryDto> getCategories() {
        return catalogService.listCategories();
    }

    @GetMapping("/products")
    public List<CatalogDtos.ProductDto> getProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean inStockOnly,
            @RequestParam(required = false) Boolean discountedOnly,
            @RequestParam(required = false) String sort
    ) {
        return catalogService.listProducts(q, category, minPrice, maxPrice, inStockOnly, discountedOnly, sort);
    }

    @GetMapping("/products/{sku}")
    public CatalogDtos.ProductDto getProduct(@PathVariable String sku) {
        return catalogService.getProductBySku(sku);
    }

    @GetMapping("/store-layout")
    public CatalogDtos.StoreLayoutDto getStoreLayout() {
        return catalogService.getStoreLayout();
    }
}
