package com.immersivemart;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class ImmersiveMartApiIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void storeLayoutReturns6Categories15FixturesAnd36DistinctSkus() throws Exception {
        MvcResult res = mockMvc.perform(get("/api/v1/store-layout"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        assertThat(root.get("categories").size()).isEqualTo(6);
        assertThat(root.get("fixtures").size()).isGreaterThanOrEqualTo(15);
        assertThat(root.get("products").size()).isGreaterThanOrEqualTo(36);
        assertThat(root.get("placements").size()).isGreaterThanOrEqualTo(36);
    }

    @Test
    void catalogSearchCategoryAndPriceFiltersWork() throws Exception {
        mockMvc.perform(get("/api/v1/products").param("q", "Honeycrisp"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].sku").value("PRD-APL-001"));

        mockMvc.perform(get("/api/v1/products")
                        .param("category", "dairy-eggs")
                        .param("maxPrice", "5.00")
                        .param("inStockOnly", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").isNotEmpty());
    }

    @Test
    void cartPersistenceStockValidationCheckoutIdempotencyAndDeclineRollbackWork() throws Exception {
        String session = "test-session-" + UUID.randomUUID();
        String sku = "DRY-MLK-007";

        // Read starting inventory
        JsonNode invBefore = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/inventory/" + sku))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString());
        int stockBefore = invBefore.get("availableQuantity").asInt();
        assertThat(stockBefore).isGreaterThanOrEqualTo(5);

        // Exceeding stock limit must fail cleanly with 409 Conflict
        mockMvc.perform(post("/api/v1/carts/" + session + "/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sku": "SNK-ALM-034", "quantity": 50}
                                """))
                .andExpect(status().isConflict());

        // Add 2 units of milk
        mockMvc.perform(post("/api/v1/carts/" + session + "/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sku\": \"" + sku + "\", \"quantity\": 2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.totalAmount").value(7.78));

        // Verify cart persists on subsequent GET
        mockMvc.perform(get("/api/v1/carts/" + session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2));

        // Simulated decline payment rolls back cleanly without deducting stock
        String declinePayload = """
                {
                  "sessionToken": "%s",
                  "customerName": "Test Decline",
                  "customerEmail": "decline@example.com",
                  "customerPhone": "+1-555-0100",
                  "shippingStreet": "100 Main St",
                  "shippingCity": "Portland",
                  "shippingPostalCode": "97205",
                  "shippingCountry": "US",
                  "deliveryMethod": "STANDARD",
                  "paymentMethod": "CARD",
                  "cardHolderName": "Test Decline",
                  "cardLastFour": "0002",
                  "paymentToken": "DECLINE_TEST"
                }
                """.formatted(session);
        mockMvc.perform(post("/api/v1/checkout")
                        .header("Idempotency-Key", "idem-decline-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(declinePayload))
                .andExpect(status().isPaymentRequired());

        // Stock must be unchanged after declined payment
        JsonNode invAfterDecline = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/inventory/" + sku))
                        .andReturn().getResponse().getContentAsString());
        assertThat(invAfterDecline.get("availableQuantity").asInt()).isEqualTo(stockBefore);

        // Successful checkout with server-authoritative total (even if extra tampered fields were injected!)
        String idemKey = "idem-ok-" + UUID.randomUUID();
        String okPayload = """
                {
                  "sessionToken": "%s",
                  "customerName": "Elena Vance",
                  "customerEmail": "elena@example.com",
                  "customerPhone": "+1-555-0194",
                  "shippingStreet": "742 Evergreen Terrace",
                  "shippingCity": "Portland",
                  "shippingPostalCode": "97205",
                  "shippingCountry": "US",
                  "deliveryMethod": "STANDARD",
                  "paymentMethod": "CARD",
                  "cardHolderName": "Elena Vance",
                  "cardLastFour": "4242",
                  "totalAmount": 0.01
                }
                """.formatted(session);

        MvcResult firstCheckout = mockMvc.perform(post("/api/v1/checkout")
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(okPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderStatus").value("CONFIRMED"))
                .andExpect(jsonPath("$.paymentStatus").value("CAPTURED"))
                .andExpect(jsonPath("$.subtotalAmount").value(7.78))
                .andExpect(jsonPath("$.deliveryFee").value(4.99))
                .andExpect(jsonPath("$.totalAmount").value(12.77))
                .andReturn();

        String orderRef = objectMapper.readTree(firstCheckout.getResponse().getContentAsString())
                .get("orderReference").asText();
        assertThat(orderRef).startsWith("IM-");

        // Idempotent replay with same key returns exact same order without deducting stock a second time
        MvcResult replay = mockMvc.perform(post("/api/v1/checkout")
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(okPayload))
                .andExpect(status().isCreated())
                .andReturn();
        assertThat(objectMapper.readTree(replay.getResponse().getContentAsString())
                .get("orderReference").asText()).isEqualTo(orderRef);

        // Cross-session idempotency replay must be rejected with 409 Conflict (no cross-session PII leak!)
        String hijackPayload = okPayload.replace(session, "other-session-" + UUID.randomUUID());
        mockMvc.perform(post("/api/v1/checkout")
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hijackPayload))
                .andExpect(status().isConflict());

        // Inventory deducted exactly once (by 2 units)
        JsonNode invAfterCheckout = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/inventory/" + sku))
                        .andReturn().getResponse().getContentAsString());
        assertThat(invAfterCheckout.get("availableQuantity").asInt()).isEqualTo(stockBefore - 2);

        // Cart cleared after checkout
        mockMvc.perform(get("/api/v1/carts/" + session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(0));

        // Unauthenticated order lookup without matching X-Session-Token must be rejected (403 Forbidden - anti-IDOR)
        mockMvc.perform(get("/api/v1/orders/" + orderRef))
                .andExpect(status().isForbidden());

        // Persisted order retrievable with matching X-Session-Token header
        mockMvc.perform(get("/api/v1/orders/" + orderRef)
                        .header("X-Session-Token", session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderReference").value(orderRef));
    }

    @Test
    void adminEndpointsEnforceRbacAndPersistUpdates() throws Exception {
        // Unauthenticated requests to /api/v1/admin/** must receive 401
        mockMvc.perform(get("/api/v1/admin/orders"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/v1/admin/inventory/BEV-YUZ-014")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantityOnHand\": 99}"))
                .andExpect(status().isUnauthorized());

        // Authenticated ADMIN succeeds
        mockMvc.perform(get("/api/v1/admin/me")
                        .with(SecurityMockMvcRequestPostProcessors.httpBasic("storeadmin", "VerdantAdmin!2026")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true));

        mockMvc.perform(put("/api/v1/admin/inventory/BEV-YUZ-014")
                        .with(SecurityMockMvcRequestPostProcessors.httpBasic("storeadmin", "VerdantAdmin!2026"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantityOnHand\": 105}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantityOnHand").value(105));

        mockMvc.perform(get("/api/v1/admin/orders")
                        .with(SecurityMockMvcRequestPostProcessors.httpBasic("storeadmin", "VerdantAdmin!2026")))
                .andExpect(status().isOk());
    }
}
