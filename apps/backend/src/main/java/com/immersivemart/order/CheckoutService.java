package com.immersivemart.order;

import com.immersivemart.cart.ShoppingCartEntity;
import com.immersivemart.cart.ShoppingCartItemEntity;
import com.immersivemart.cart.ShoppingCartRepository;
import com.immersivemart.catalog.CatalogService;
import com.immersivemart.catalog.ProductEntity;
import com.immersivemart.common.BusinessRuleException;
import com.immersivemart.common.ResourceNotFoundException;
import com.immersivemart.inventory.InventoryService;
import com.immersivemart.payment.PaymentGateway;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.Year;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class CheckoutService {

    private static final BigDecimal FREE_STANDARD_THRESHOLD = new BigDecimal("50.00");
    private static final BigDecimal STANDARD_FEE = new BigDecimal("4.99");
    private static final BigDecimal EXPRESS_FEE = new BigDecimal("9.99");

    private final ShoppingCartRepository cartRepository;
    private final OrderRepository orderRepository;
    private final InventoryService inventoryService;
    private final PaymentGateway paymentGateway;

    public CheckoutService(
            ShoppingCartRepository cartRepository,
            OrderRepository orderRepository,
            InventoryService inventoryService,
            PaymentGateway paymentGateway
    ) {
        this.cartRepository = cartRepository;
        this.orderRepository = orderRepository;
        this.inventoryService = inventoryService;
        this.paymentGateway = paymentGateway;
    }

    @Transactional
    public CheckoutDtos.OrderConfirmationDto checkout(String idempotencyKey, CheckoutDtos.CheckoutRequestDto req) {
        if (idempotencyKey == null || idempotencyKey.isBlank() || idempotencyKey.trim().length() > 128) {
            throw new BusinessRuleException("Idempotency-Key header (1..128 chars) is required for checkout.");
        }
        String trimmedKey = idempotencyKey.trim();

        // Session-scoped idempotent replay: prevent cross-session PII disclosure
        Optional<OrderEntity> existing = orderRepository.findByIdempotencyKey(trimmedKey);
        if (existing.isPresent()) {
            if (!existing.get().getSessionToken().equals(req.sessionToken())) {
                throw new BusinessRuleException("Idempotency-Key belongs to a different shopping session.", HttpStatus.CONFLICT);
            }
            return toConfirmation(existing.get());
        }

        ShoppingCartEntity cart = cartRepository.findBySessionToken(req.sessionToken())
                .orElseThrow(() -> new BusinessRuleException("Shopping cart is empty."));

        if (cart.getItems().isEmpty()) {
            throw new BusinessRuleException("Shopping cart is empty.");
        }

        // Validate live stock & compute authoritative BigDecimal totals strictly from DB products
        BigDecimal subtotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal discountTotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal netSubtotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        String orderRef = "IM-" + Year.now().getValue() + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
        OrderEntity order = new OrderEntity();
        order.setOrderReference(orderRef);
        order.setIdempotencyKey(trimmedKey);
        order.setSessionToken(req.sessionToken());
        order.setCustomerName(req.customerName().trim());
        order.setCustomerEmail(req.customerEmail().trim());
        order.setCustomerPhone(req.customerPhone().trim());
        order.setShippingStreet(req.shippingStreet().trim());
        order.setShippingCity(req.shippingCity().trim());
        order.setShippingPostalCode(req.shippingPostalCode().trim());
        order.setShippingCountry(req.shippingCountry().trim());
        order.setDeliveryMethod(req.deliveryMethod());

        for (ShoppingCartItemEntity ci : cart.getItems()) {
            ProductEntity product = ci.getProduct();
            int qty = ci.getQuantity();
            inventoryService.assertSufficientStock(product, qty);

            BigDecimal effUnit = CatalogService.computeEffectivePrice(product.getUnitPrice(), product.getDiscountPercent());
            BigDecimal lineSub = product.getUnitPrice().multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineNet = effUnit.multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineDisc = lineSub.subtract(lineNet).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);

            subtotal = subtotal.add(lineSub);
            discountTotal = discountTotal.add(lineDisc);
            netSubtotal = netSubtotal.add(lineNet);

            OrderItemEntity oi = new OrderItemEntity();
            oi.setOrder(order);
            oi.setProduct(product);
            oi.setSku(product.getSku());
            oi.setProductName(product.getName());
            oi.setQuantity(qty);
            oi.setUnitPrice(product.getUnitPrice());
            oi.setDiscountPercent(product.getDiscountPercent());
            oi.setLineTotal(lineNet);
            order.getItems().add(oi);
        }

        BigDecimal deliveryFee = computeDeliveryFee(netSubtotal, req.deliveryMethod());
        BigDecimal grandTotal = netSubtotal.add(deliveryFee).setScale(2, RoundingMode.HALF_UP);

        // Deduct stock atomically inside this transaction BEFORE charging payment
        // (optimistic @Version prevents overselling; payment decline rolls back transaction cleanly)
        for (ShoppingCartItemEntity ci : cart.getItems()) {
            inventoryService.deductStock(ci.getProduct(), ci.getQuantity());
        }

        // Process simulated payment through extensible PaymentGateway
        PaymentGateway.PaymentAuthorizationResult payRes = paymentGateway.authorizeAndCapture(
                new PaymentGateway.PaymentChargeRequest(
                        orderRef,
                        grandTotal,
                        "USD",
                        req.paymentMethod(),
                        req.cardHolderName(),
                        req.cardLastFour(),
                        req.paymentToken()
                )
        );
        if (!payRes.approved()) {
            throw new BusinessRuleException(
                    payRes.failureMessage() != null ? payRes.failureMessage() : "Payment authorization declined.",
                    HttpStatus.PAYMENT_REQUIRED
            );
        }

        order.setSubtotalAmount(subtotal.setScale(2, RoundingMode.HALF_UP));
        order.setDiscountAmount(discountTotal.setScale(2, RoundingMode.HALF_UP));
        order.setDeliveryFee(deliveryFee);
        order.setTotalAmount(grandTotal);
        order.setPaymentProvider(payRes.providerName());
        order.setPaymentReference(payRes.paymentReference());
        order.setPaymentStatus(payRes.status());
        order.setOrderStatus("CONFIRMED");

        OrderEntity saved = orderRepository.save(order);

        // Clear active shopping cart after verified order creation
        cart.getItems().clear();
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);

        return toConfirmation(saved);
    }

    @Transactional(readOnly = true)
    public CheckoutDtos.OrderConfirmationDto getOrder(String orderReference, String sessionToken, boolean isAdmin) {
        OrderEntity order = orderRepository.findByOrderReference(orderReference)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderReference));
        if (!isAdmin && (sessionToken == null || !sessionToken.equals(order.getSessionToken()))) {
            throw new BusinessRuleException("Access denied for order reference.", HttpStatus.FORBIDDEN);
        }
        return toConfirmation(order);
    }

    @Transactional(readOnly = true)
    public List<CheckoutDtos.OrderConfirmationDto> listAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toConfirmation)
                .toList();
    }

    private BigDecimal computeDeliveryFee(BigDecimal netSubtotal, String deliveryMethod) {
        if ("PICKUP".equalsIgnoreCase(deliveryMethod)) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        if ("EXPRESS".equalsIgnoreCase(deliveryMethod)) {
            return EXPRESS_FEE;
        }
        return netSubtotal.compareTo(FREE_STANDARD_THRESHOLD) >= 0
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : STANDARD_FEE;
    }

    public CheckoutDtos.OrderConfirmationDto toConfirmation(OrderEntity o) {
        String address = String.format("%s, %s %s, %s",
                o.getShippingStreet(), o.getShippingCity(), o.getShippingPostalCode(), o.getShippingCountry());
        List<CheckoutDtos.OrderLineItemDto> items = o.getItems().stream()
                .map(i -> new CheckoutDtos.OrderLineItemDto(
                        i.getSku(), i.getProductName(), i.getQuantity(),
                        i.getUnitPrice(), i.getDiscountPercent(), i.getLineTotal()))
                .toList();
        return new CheckoutDtos.OrderConfirmationDto(
                o.getOrderReference(),
                o.getOrderStatus(),
                o.getPaymentStatus(),
                o.getPaymentProvider(),
                o.getPaymentReference(),
                o.getCustomerName(),
                o.getCustomerEmail(),
                address,
                o.getDeliveryMethod(),
                o.getSubtotalAmount(),
                o.getDiscountAmount(),
                o.getDeliveryFee(),
                o.getTotalAmount(),
                o.getCreatedAt(),
                items
        );
    }
}
