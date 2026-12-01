-- Uma música não se repete no mesmo culto: mantém a primeira ocorrência (menor posição).
DELETE FROM service_songs ss
 USING (SELECT id,
               ROW_NUMBER() OVER (PARTITION BY service_id, song_id ORDER BY position, id) AS rn
          FROM service_songs) d
 WHERE ss.id = d.id AND d.rn > 1;

-- Renumera as posições que ficaram com lacunas.
UPDATE service_songs ss
   SET position = r.pos
  FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY service_id ORDER BY position, id) AS pos
          FROM service_songs) r
 WHERE ss.id = r.id AND ss.position <> r.pos;

ALTER TABLE service_songs ADD CONSTRAINT ux_service_songs_song UNIQUE (service_id, song_id);
