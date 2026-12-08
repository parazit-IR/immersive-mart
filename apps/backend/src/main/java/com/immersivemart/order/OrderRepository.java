package com.immersivemart.order;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<OrderEntity, UUID> {
    Optional<OrderEntity> findByOrderReference(String orderReference);
    Optional<OrderEntity> findByIdempotencyKey(String idempotencyKey);
    List<OrderEntity> findAllByOrderByCreatedAtDesc();
}
