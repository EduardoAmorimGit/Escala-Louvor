-- Tom de cada cantor em cada música do culto.
ALTER TABLE service_song_vocalists ADD COLUMN song_key VARCHAR(10);
UPDATE service_song_vocalists v
   SET song_key = ss.song_key
  FROM service_songs ss
 WHERE ss.id = v.service_song_id AND ss.song_key IS NOT NULL;

-- Último tom usado por cada cantor em cada música: vem preenchido na próxima vez.
CREATE TABLE singer_song_keys (
    song_id     BIGINT      NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    song_key    VARCHAR(10) NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (song_id, user_id)
);
CREATE INDEX ix_singer_song_keys_user ON singer_song_keys (user_id);

INSERT INTO singer_song_keys (song_id, user_id, song_key)
SELECT DISTINCT ON (ss.song_id, v.user_id) ss.song_id, v.user_id, v.song_key
  FROM service_song_vocalists v
  JOIN service_songs ss ON ss.id = v.service_song_id
  JOIN services s ON s.id = ss.service_id
 WHERE v.song_key IS NOT NULL
 ORDER BY ss.song_id, v.user_id, s.service_date DESC, s.start_time DESC;
