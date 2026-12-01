-- Um tom por música no culto: duetos que ainda não têm o tom da música recebem o tom
-- em comum dos cantores (quando todos cantavam no mesmo tom).
UPDATE service_songs ss
   SET song_key = k.song_key
  FROM (SELECT service_song_id, MIN(song_key) AS song_key
          FROM service_song_vocalists
         GROUP BY service_song_id
        HAVING COUNT(*) > 1 AND COUNT(DISTINCT song_key) = 1 AND COUNT(song_key) = COUNT(*)) k
 WHERE ss.id = k.service_song_id AND ss.song_key IS NULL;
