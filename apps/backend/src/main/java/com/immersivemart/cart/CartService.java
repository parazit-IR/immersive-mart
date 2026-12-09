package com.immersivemart.cart;

import com.immersivemart.catalog.CatalogDtos;
import com.immersivemart.catalog.CatalogService;
import com.immersivemart.catalog.ProductEntity;
import com.immersivemart.catalog.ProductRepository;
import com.immersivemart.common.ResourceNotFoundException;
import com.immersivemart.inventory.InventoryEntity;
import com.immersivemart.inventory.InventoryRepository;
import com.immersivemart.inventory.InventoryService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CartService {

    private final ShoppingCartRepository cartRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final InventoryService inventoryService;

    public CartService(
            ShoppingCartRepository cartRepository,
            ProductRepository productRepository,
            InventoryRepository inventoryRepository,
            InventoryService inventoryService
    ) {
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.inventoryService = inventoryService;
    }

    @Transactional
    public ShoppingCartEntity getOrCreateCart(String sessionToken) {
        return cartRepository.findBySessionToken(sessionToken).orElseGet(() -> {
            ShoppingCartEntity c = new ShoppingCartEntity();
            c.setSessionToken(sessionToken);
            return cartRepository.save(c);
        });
    }

    @Transactional(readOnly = true)
    public CartDtos.CartResponseDto getCart(String sessionToken) {
        return cartRepository.findBySessionToken(sessionToken)
                .map(this::toResponse)
                .orElseGet(() -> new CartDtos.CartResponseDto(
                        sessionToken,
                        List.of(),
                        0,
                        BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                        BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                        BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                ));
    }

    @Transactional
    public CartDtos.CartResponseDto addItem(String sessionToken, String sku, int quantity) {
        ShoppingCartEntity cart = getOrCreateCart(sessionToken);
        ProductEntity product = productRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found for SKU: " + sku));

        Optional<ShoppingCartItemEntity> existing = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(product.getId()))
                .findFirst();

        int newQty = existing.map(i -> i.getQuantity() + quantity).orElse(quantity);
        inventoryService.assertSufficientStock(product, newQty);

        if (existing.isPresent()) {
            existing.get().setQuantity(newQty);
        } else {
            ShoppingCartItemEntity item = new ShoppingCartItemEntity();
            item.setCart(cart);
            item.setProduct(product);
            item.setQuantity(newQty);
            cart.getItems().add(item);
        }
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);
        return toResponse(cart);
    }

    @Transactional
    public CartDtos.CartResponseDto updateItem(String sessionToken, String sku, int quantity) {
        ShoppingCartEntity cart = getOrCreateCart(sessionToken);
        if (quantity <= 0) {
            return removeItem(sessionToken, sku);
        }
        ProductEntity product = productRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found for SKU: " + sku));
        inventoryService.assertSufficientStock(product, quantity);

        Optional<ShoppingCartItemEntity> existing = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(product.getId()))
                .findFirst();

        if (existing.isPresent()) {
            existing.get().setQuantity(quantity);
        } else {
            ShoppingCartItemEntity item = new ShoppingCartItemEntity();
            item.setCart(cart);
            item.setProduct(product);
            item.setQuantity(quantity);
            cart.getItems().add(item);
        }
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);
        return toResponse(cart);
    }

    @Transactional
    public CartDtos.CartResponseDto removeItem(String sessionToken, String sku) {
        ShoppingCartEntity cart = getOrCreateCart(sessionToken);
        cart.getItems().removeIf(i -> i.getProduct().getSku().equals(sku));
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);
        return toResponse(cart);
    }

    @Transactional
    public CartDtos.CartResponseDto clearCart(String sessionToken) {
        ShoppingCartEntity cart = getOrCreateCart(sessionToken);
        cart.getItems().clear();
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);
        return toResponse(cart);
    }

    public CartDtos.CartResponseDto toResponse(ShoppingCartEntity cart) {
        List<Long> productIds = cart.getItems().stream()
                .map(i -> i.getProduct().getId())
                .toList();
        Map<Long, InventoryEntity> invMap = productIds.isEmpty()
                ? Map.of()
                : inventoryRepository.findAllById(productIds).stream()
                        .collect(Collectors.toMap(InventoryEntity::getProductId, Function.identity()));

        List<CartDtos.CartItemDto> itemDtos = new ArrayList<>();
        int totalItems = 0;
        BigDecimal subtotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal discountTotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal netTotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        for (ShoppingCartItemEntity item : cart.getItems()) {
            ProductEntity p = item.getProduct();
            int qty = item.getQuantity();
            BigDecimal effUnit = CatalogService.computeEffectivePrice(p.getUnitPrice(), p.getDiscountPercent());
            BigDecimal lineSub = p.getUnitPrice().multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTot = effUnit.multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineDisc = lineSub.subtract(lineTot).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);

            InventoryEntity inv = invMap.get(p.getId());
            int availStock = inv == null ? 0 : inv.getAvailableQuantity();

            itemDtos.add(new CartDtos.CartItemDto(
                    p.getSku(),
                    p.getName(),
                    p.getBrand(),
                    p.getCategory().getName(),
                    p.getUnitPrice(),
                    p.getDiscountPercent(),
                    effUnit,
                    qty,
                    lineSub,
                    lineDisc,
                    lineTot,
                    p.getImageUrl(),
                    p.getArchetype(),
                    p.getPackageColorHex(),
                    p.getAccentColorHex(),
                    p.getTextureUrl(),
                    new CatalogDtos.DimensionsDto(p.getDimWidthCm(), p.getDimHeightCm(), p.getDimDepthCm()),
                    availStock,
                    p.getCategory().getAisleLabel()
            ));

            totalItems += qty;
            subtotal = subtotal.add(lineSub);
            discountTotal = discountTotal.add(lineDisc);
            netTotal = netTotal.add(lineTot);
        }

        return new CartDtos.CartResponseDto(
                cart.getSessionToken(),
                itemDtos,
                totalItems,
                subtotal.setScale(2, RoundingMode.HALF_UP),
                discountTotal.setScale(2, RoundingMode.HALF_UP),
                netTotal.setScale(2, RoundingMode.HALF_UP)
        );
    }
}
