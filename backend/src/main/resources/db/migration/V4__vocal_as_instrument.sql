-- O vocal passa a ser um instrumento como os demais (marcado com vocal = TRUE), para aparecer
-- junto com os instrumentos nas habilidades, nas disponibilidades e na escala.
ALTER TABLE instruments ADD COLUMN vocal BOOLEAN NOT NULL DEFAULT FALSE;
CREATE UNIQUE INDEX ux_instruments_single_vocal ON instruments (vocal) WHERE vocal;

INSERT INTO instruments (name, display_order, vocal)
SELECT 'Vocal', 0, TRUE
 WHERE NOT EXISTS (SELECT 1 FROM instruments WHERE lower(name) = 'vocal');
UPDATE instruments SET vocal = TRUE, active = TRUE WHERE lower(name) = 'vocal';

-- Quem participava do vocal ganha o instrumento Vocal.
INSERT INTO musician_instruments (musician_profile_id, instrument_id)
SELECT p.id, i.id
  FROM musician_profiles p
  JOIN instruments i ON i.vocal
 WHERE p.sings_vocal
ON CONFLICT DO NOTHING;

ALTER TABLE musician_profiles DROP COLUMN sings_vocal;

-- Na escala, o vocal deixa de ser "instrumento nulo".
UPDATE scale_assignments
   SET instrument_id = (SELECT id FROM instruments WHERE vocal)
 WHERE instrument_id IS NULL;

DROP INDEX ux_scale_instrument;
DROP INDEX ux_scale_vocal;
ALTER TABLE scale_assignments ALTER COLUMN instrument_id SET NOT NULL;
ALTER TABLE scale_assignments
    ADD CONSTRAINT ux_scale_assignment UNIQUE (service_id, user_id, instrument_id);
