-- Código secreto por conta, incluído no token de login. Muda quando a senha muda ou a conta é
-- desativada: tokens antigos (ou de uma conta apagada cujo id foi reaproveitado) deixam de valer.
ALTER TABLE users ADD COLUMN security_stamp VARCHAR(36);
UPDATE users SET security_stamp = gen_random_uuid()::text;
ALTER TABLE users ALTER COLUMN security_stamp SET NOT NULL;
