-- ImmersiveMart V1 Initial Relational Schema (PostgreSQL 16)

CREATE TABLE categories (
    id              BIGSERIAL PRIMARY KEY,
    slug            VARCHAR(64)  NOT NULL UNIQUE,
    name            VARCHAR(120) NOT NULL,
    department_zone VARCHAR(120) NOT NULL,
    aisle_label     VARCHAR(120) NOT NULL,
    display_order   INT          NOT NULL DEFAULT 0,
    accent_color    VARCHAR(16)  NOT NULL DEFAULT '#15803d'
);

CREATE TABLE products (
    id                BIGSERIAL PRIMARY KEY,
    sku               VARCHAR(64)    NOT NULL UNIQUE,
    name              VARCHAR(180)   NOT NULL,
    brand             VARCHAR(120)   NOT NULL,
    category_id       BIGINT         NOT NULL REFERENCES categories(id),
    unit_price        NUMERIC(10,2)  NOT NULL CHECK (unit_price >= 0),
    discount_percent  NUMERIC(5,2)   NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
    description       TEXT           NOT NULL,
    weight_volume     VARCHAR(64)    NOT NULL,
    ingredients       TEXT           NOT NULL,
    image_url         VARCHAR(255)   NOT NULL,
    model_url         VARCHAR(255)   NOT NULL,
    texture_url       VARCHAR(255)   NOT NULL,
    archetype         VARCHAR(64)    NOT NULL,
    package_color_hex VARCHAR(16)    NOT NULL,
    accent_color_hex  VARCHAR(16)    NOT NULL,
    dim_width_cm      NUMERIC(6,2)   NOT NULL CHECK (dim_width_cm > 0),
    dim_height_cm     NUMERIC(6,2)   NOT NULL CHECK (dim_height_cm > 0),
    dim_depth_cm      NUMERIC(6,2)   NOT NULL CHECK (dim_depth_cm > 0),
    active            BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_active ON products(active);
CREATE INDEX idx_products_name ON products(LOWER(name));

CREATE TABLE inventory (
    product_id        BIGINT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    quantity_on_hand  INT    NOT NULL CHECK (quantity_on_hand >= 0),
    reserved_quantity INT    NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
    reorder_threshold INT    NOT NULL DEFAULT 10,
    version           BIGINT NOT NULL DEFAULT 0,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE store_fixtures (
    id           BIGSERIAL PRIMARY KEY,
    fixture_code VARCHAR(32)   NOT NULL UNIQUE,
    fixture_type VARCHAR(32)   NOT NULL,
    zone_name    VARCHAR(120)  NOT NULL,
    aisle_number INT           NOT NULL DEFAULT 0,
    pos_x        NUMERIC(8,3)  NOT NULL,
    pos_y        NUMERIC(8,3)  NOT NULL DEFAULT 0,
    pos_z        NUMERIC(8,3)  NOT NULL,
    rot_y        NUMERIC(8,4)  NOT NULL DEFAULT 0,
    width_m      NUMERIC(8,3)  NOT NULL,
    height_m     NUMERIC(8,3)  NOT NULL,
    depth_m      NUMERIC(8,3)  NOT NULL
);

CREATE TABLE shelf_placements (
    id          BIGSERIAL PRIMARY KEY,
    product_id  BIGINT      NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
    fixture_id  BIGINT      NOT NULL REFERENCES store_fixtures(id) ON DELETE CASCADE,
    side        VARCHAR(16) NOT NULL DEFAULT 'front',
    shelf_level INT         NOT NULL CHECK (shelf_level >= 0 AND shelf_level <= 5),
    slot_index  INT         NOT NULL CHECK (slot_index >= 0),
    facings     INT         NOT NULL DEFAULT 5 CHECK (facings >= 1),
    depth_count INT         NOT NULL DEFAULT 4 CHECK (depth_count >= 1)
);

CREATE INDEX idx_shelf_placements_fixture ON shelf_placements(fixture_id);

CREATE TABLE shopping_carts (
    id            UUID PRIMARY KEY,
    session_token VARCHAR(128) NOT NULL UNIQUE,
    status        VARCHAR(32)  NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_shopping_carts_token ON shopping_carts(session_token);

CREATE TABLE shopping_cart_items (
    id         BIGSERIAL PRIMARY KEY,
    cart_id    UUID   NOT NULL REFERENCES shopping_carts(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id),
    quantity   INT    NOT NULL CHECK (quantity > 0),
    UNIQUE (cart_id, product_id)
);

CREATE TABLE orders (
    id                   UUID PRIMARY KEY,
    order_reference      VARCHAR(32)   NOT NULL UNIQUE,
    idempotency_key      VARCHAR(128)  NOT NULL UNIQUE,
    session_token        VARCHAR(128)  NOT NULL,
    customer_name        VARCHAR(160)  NOT NULL,
    customer_email       VARCHAR(180)  NOT NULL,
    customer_phone       VARCHAR(48)   NOT NULL,
    shipping_street      VARCHAR(200)  NOT NULL,
    shipping_city        VARCHAR(120)  NOT NULL,
    shipping_postal_code VARCHAR(32)   NOT NULL,
    shipping_country     VARCHAR(100)  NOT NULL,
    delivery_method      VARCHAR(32)   NOT NULL,
    subtotal_amount      NUMERIC(10,2) NOT NULL CHECK (subtotal_amount >= 0),
    discount_amount      NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    delivery_fee         NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
    total_amount         NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
    payment_provider     VARCHAR(64)   NOT NULL,
    payment_reference    VARCHAR(64)   NOT NULL,
    payment_status       VARCHAR(32)   NOT NULL,
    order_status         VARCHAR(32)   NOT NULL,
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_session_token ON orders(session_token);

CREATE TABLE order_items (
    id               BIGSERIAL PRIMARY KEY,
    order_id         UUID          NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id       BIGINT        NOT NULL REFERENCES products(id),
    sku              VARCHAR(64)   NOT NULL,
    product_name     VARCHAR(180)  NOT NULL,
    quantity         INT           NOT NULL CHECK (quantity > 0),
    unit_price       NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
    discount_percent NUMERIC(5,2)  NOT NULL DEFAULT 0,
    line_total       NUMERIC(10,2) NOT NULL CHECK (line_total >= 0)
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);

CREATE TABLE admin_audit_log (
    id          BIGSERIAL PRIMARY KEY,
    actor       VARCHAR(120) NOT NULL,
    action      VARCHAR(64)  NOT NULL,
    entity_type VARCHAR(64)  NOT NULL,
    entity_id   VARCHAR(128) NOT NULL,
    details     TEXT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
