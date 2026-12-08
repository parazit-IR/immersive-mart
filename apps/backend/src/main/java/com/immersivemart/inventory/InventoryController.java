package com.immersivemart.inventory;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public List<InventoryService.InventoryStatusDto> getAll() {
        return inventoryService.listAll();
    }

    @GetMapping("/{sku}")
    public InventoryService.InventoryStatusDto getBySku(@PathVariable String sku) {
        return inventoryService.getBySku(sku);
    }
}
