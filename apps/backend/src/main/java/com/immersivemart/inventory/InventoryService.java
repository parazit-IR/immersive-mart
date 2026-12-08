package com.immersivemart.inventory;

import com.immersivemart.catalog.ProductEntity;
import com.immersivemart.catalog.ProductRepository;
import com.immersivemart.common.BusinessRuleException;
import com.immersivemart.common.ResourceNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class InventoryService {

    public record InventoryStatusDto(
            String sku,
            String productName,
            int quantityOnHand,
            int reservedQuantity,
            int availableQuantity,
            boolean available
    ) {}

    private final InventoryRepository inventoryRepository;
    private final ProductRepository productRepository;

    public InventoryService(InventoryRepository inventoryRepository, ProductRepository productRepository) {
        this.inventoryRepository = inventoryRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<InventoryStatusDto> listAll() {
        Map<Long, InventoryEntity> invMap = inventoryRepository.findAll().stream()
                .collect(Collectors.toMap(InventoryEntity::getProductId, Function.identity()));
        return productRepository.findAllByOrderByIdAsc().stream()
                .map(p -> toDto(p, invMap.get(p.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public InventoryStatusDto getBySku(String sku) {
        ProductEntity p = productRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found for SKU: " + sku));
        InventoryEntity inv = inventoryRepository.findById(p.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Inventory record missing for SKU: " + sku));
        return toDto(p, inv);
    }

    @Transactional(readOnly = true)
    public void assertSufficientStock(ProductEntity product, int requestedQty) {
        if (!product.isActive()) {
            throw new BusinessRuleException("Product " + product.getSku() + " is not currently available.", HttpStatus.CONFLICT);
        }
        InventoryEntity inv = inventoryRepository.findById(product.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Inventory missing for SKU: " + product.getSku()));
        if (requestedQty > inv.getAvailableQuantity()) {
            throw new BusinessRuleException(
                    "Insufficient inventory for " + product.getName() + ": requested " + requestedQty
                            + ", available " + inv.getAvailableQuantity(),
                    HttpStatus.CONFLICT
            );
        }
    }

    @Transactional
    public void deductStock(ProductEntity product, int quantity) {
        assertSufficientStock(product, quantity);
        InventoryEntity inv = inventoryRepository.findById(product.getId()).orElseThrow();
        inv.setQuantityOnHand(inv.getQuantityOnHand() - quantity);
        inv.setUpdatedAt(Instant.now());
        inventoryRepository.save(inv);
    }

    @Transactional
    public InventoryStatusDto updateStock(String sku, int newQuantityOnHand) {
        if (newQuantityOnHand < 0) {
            throw new BusinessRuleException("Quantity on hand must be >= 0");
        }
        ProductEntity p = productRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found for SKU: " + sku));
        InventoryEntity inv = inventoryRepository.findById(p.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Inventory record missing for SKU: " + sku));
        inv.setQuantityOnHand(newQuantityOnHand);
        inv.setUpdatedAt(Instant.now());
        inventoryRepository.save(inv);
        return toDto(p, inv);
    }

    private InventoryStatusDto toDto(ProductEntity p, InventoryEntity inv) {
        int onHand = inv == null ? 0 : inv.getQuantityOnHand();
        int reserved = inv == null ? 0 : inv.getReservedQuantity();
        int avail = Math.max(0, onHand - reserved);
        return new InventoryStatusDto(p.getSku(), p.getName(), onHand, reserved, avail, p.isActive() && avail > 0);
    }
}
