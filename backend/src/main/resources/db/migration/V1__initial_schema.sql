-- Usuários (administradores e músicos)
CREATE TABLE users (
    id             BIGSERIAL PRIMARY KEY,
    full_name      VARCHAR(120) NOT NULL,
    email          VARCHAR(160) NOT NULL,
    password_hash  VARCHAR(100) NOT NULL,
    role           VARCHAR(20)  NOT NULL CHECK (role IN ('ADMIN', 'MUSICIAN')),
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_users_email ON users (lower(email));

-- Instrumentos administráveis
CREATE TABLE instruments (
    id             BIGSERIAL PRIMARY KEY,
    name           VARCHAR(60) NOT NULL,
    display_order  INT         NOT NULL DEFAULT 0,
    active         BOOLEAN     NOT NULL DEFAULT TRUE
);
CREATE UNIQUE INDEX ux_instruments_name ON instruments (lower(name));

-- Perfil musical (1:1 com o usuário músico)
CREATE TABLE musician_profiles (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT  NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    sings_vocal  BOOLEAN NOT NULL DEFAULT FALSE,
    phone        VARCHAR(30)
);

CREATE TABLE musician_instruments (
    musician_profile_id  BIGINT NOT NULL REFERENCES musician_profiles (id) ON DELETE CASCADE,
    instrument_id        BIGINT NOT NULL REFERENCES instruments (id),
    PRIMARY KEY (musician_profile_id, instrument_id)
);
CREATE INDEX ix_musician_instruments_instrument ON musician_instruments (instrument_id);

-- Programação mensal: controla o período de preenchimento da disponibilidade
CREATE TABLE month_schedules (
    id                  BIGSERIAL PRIMARY KEY,
    year                INT     NOT NULL CHECK (year BETWEEN 2000 AND 2100),
    month               INT     NOT NULL CHECK (month BETWEEN 1 AND 12),
    availability_open   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (year, month)
);

-- Cultos (podem existir dois no mesmo dia, em horários diferentes)
CREATE TABLE services (
    id                 BIGSERIAL PRIMARY KEY,
    month_schedule_id  BIGINT      NOT NULL REFERENCES month_schedules (id),
    service_date       DATE        NOT NULL,
    start_time         TIME        NOT NULL,
    day_of_week        VARCHAR(10) NOT NULL,
    description        VARCHAR(120) NOT NULL,
    notes              VARCHAR(500),
    active             BOOLEAN     NOT NULL DEFAULT TRUE,
    scale_status       VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (scale_status IN ('DRAFT', 'PUBLISHED')),
    published_at       TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ux_services_date_time UNIQUE (service_date, start_time)
);
CREATE INDEX ix_services_month ON services (month_schedule_id);

-- Disponibilidade: ausência de registro = não respondeu; available=false = indisponível
CREATE TABLE availabilities (
    id          BIGSERIAL PRIMARY KEY,
    service_id  BIGINT  NOT NULL REFERENCES services (id) ON DELETE CASCADE,
    user_id     BIGINT  NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    available   BOOLEAN NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ux_availabilities_service_user UNIQUE (service_id, user_id)
);
CREATE INDEX ix_availabilities_user ON availabilities (user_id);

-- Escala: cada linha é uma função exercida por um músico em um culto.
-- instrument_id nulo = vocal.
CREATE TABLE scale_assignments (
    id             BIGSERIAL PRIMARY KEY,
    service_id     BIGINT NOT NULL REFERENCES services (id) ON DELETE CASCADE,
    user_id        BIGINT NOT NULL REFERENCES users (id),
    instrument_id  BIGINT REFERENCES instruments (id),
    position       INT    NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX ux_scale_instrument ON scale_assignments (service_id, user_id, instrument_id)
    WHERE instrument_id IS NOT NULL;
CREATE UNIQUE INDEX ux_scale_vocal ON scale_assignments (service_id, user_id)
    WHERE instrument_id IS NULL;
CREATE INDEX ix_scale_assignments_user ON scale_assignments (user_id);

-- Banco de músicas
CREATE TABLE songs (
    id            BIGSERIAL PRIMARY KEY,
    title         VARCHAR(150) NOT NULL,
    artist        VARCHAR(120),
    original_key  VARCHAR(10),
    link          VARCHAR(500),
    notes         VARCHAR(500),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_songs_title ON songs (lower(title));

-- Repertório do culto
CREATE TABLE service_songs (
    id          BIGSERIAL PRIMARY KEY,
    service_id  BIGINT NOT NULL REFERENCES services (id) ON DELETE CASCADE,
    song_id     BIGINT NOT NULL REFERENCES songs (id),
    position    INT    NOT NULL,
    song_key    VARCHAR(10),
    link        VARCHAR(500),
    notes       VARCHAR(500)
);
CREATE INDEX ix_service_songs_service ON service_songs (service_id, position);
CREATE INDEX ix_service_songs_song ON service_songs (song_id);

CREATE TABLE service_song_vocalists (
    service_song_id  BIGINT NOT NULL REFERENCES service_songs (id) ON DELETE CASCADE,
    user_id          BIGINT NOT NULL REFERENCES users (id),
    PRIMARY KEY (service_song_id, user_id)
);

-- Lista inicial de instrumentos
INSERT INTO instruments (name, display_order) VALUES
    ('Violão', 1), ('Guitarra', 2), ('Baixo', 3), ('Teclado', 4), ('Bateria', 5);
