package com.immersivemart.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ShelfPlacementRepository extends JpaRepository<ShelfPlacementEntity, Long> {
    Optional<ShelfPlacementEntity> findByProductId(Long productId);
    List<ShelfPlacementEntity> findAllByOrderByIdAsc();
}
