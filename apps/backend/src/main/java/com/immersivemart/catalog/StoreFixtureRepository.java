package com.immersivemart.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface StoreFixtureRepository extends JpaRepository<StoreFixtureEntity, Long> {
    Optional<StoreFixtureEntity> findByFixtureCode(String fixtureCode);
    List<StoreFixtureEntity> findAllByOrderByIdAsc();
}
