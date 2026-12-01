-- Músico escalado sem ter marcado disponibilidade pode recusar a participação.
ALTER TABLE scale_assignments ADD COLUMN declined BOOLEAN NOT NULL DEFAULT FALSE;
