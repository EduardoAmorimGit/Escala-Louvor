-- Banda da igreja. Nesta versão existe uma única banda; a coluna users.band_id já prepara
-- o sistema para atender várias igrejas no futuro.
CREATE TABLE bands (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    invite_code     VARCHAR(40)  NOT NULL,
    invite_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_by      BIGINT       REFERENCES users (id),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ux_bands_invite_code UNIQUE (invite_code)
);

ALTER TABLE users ADD COLUMN band_id BIGINT REFERENCES bands (id);
CREATE INDEX ix_users_band ON users (band_id);
