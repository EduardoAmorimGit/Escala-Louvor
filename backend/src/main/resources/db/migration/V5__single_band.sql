-- Nesta versão o sistema atende uma única igreja: o banco garante no máximo uma banda,
-- mesmo com duas criações simultâneas. Remover este índice ao abrir para várias igrejas.
CREATE UNIQUE INDEX ux_bands_single ON bands ((TRUE));
