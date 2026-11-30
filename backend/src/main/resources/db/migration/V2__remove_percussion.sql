-- Percussão deixa de ser oferecida. Remove das habilidades dos músicos; se já foi usada em
-- alguma escala, o instrumento só é desativado para preservar o histórico.
DELETE FROM musician_instruments
 WHERE instrument_id IN (SELECT id FROM instruments WHERE lower(name) IN ('percussão', 'percussao'));

UPDATE instruments SET active = FALSE
 WHERE lower(name) IN ('percussão', 'percussao');

DELETE FROM instruments i
 WHERE lower(i.name) IN ('percussão', 'percussao')
   AND NOT EXISTS (SELECT 1 FROM scale_assignments a WHERE a.instrument_id = i.id);
