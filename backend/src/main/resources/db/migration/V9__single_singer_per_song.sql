-- Cada música do culto tem um único cantor: em músicas com mais de um, fica o primeiro cadastrado.
DELETE FROM service_song_vocalists v
 USING (SELECT service_song_id, MIN(user_id) AS keep_user
          FROM service_song_vocalists
         GROUP BY service_song_id
        HAVING COUNT(*) > 1) k
 WHERE v.service_song_id = k.service_song_id AND v.user_id <> k.keep_user;
