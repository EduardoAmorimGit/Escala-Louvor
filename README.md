# Escala de Louvor

Sistema web para gerenciar a escala do ministério de louvor: cadastro de músicos, disponibilidade mensal, montagem e publicação de escalas, banco de músicas e repertórios de cada culto.

- **Back-end:** Java 17, Spring Boot 4, Spring Security (JWT), Spring Data JPA, Flyway, PostgreSQL — `backend/`
- **Front-end:** React 19, TypeScript, Vite, Tailwind CSS, Motion (animações) — `frontend/`
- **Banco:** PostgreSQL 17 via Docker Compose

A API REST é independente da interface e pode ser usada futuramente por um app mobile.

## Pré-requisitos

- Java 17+
- Node.js 20+
- Docker Desktop (para o PostgreSQL e para os testes de integração)

Maven não precisa estar instalado: o projeto usa o Maven Wrapper (`mvnw`).

## Como executar localmente

Execute os passos nesta ordem.

1. **Configure o ambiente.** Na raiz do projeto:

   ```bash
   cp .env.example .env
   ```

   Ajuste as senhas no `.env`. O arquivo `.env` não é versionado.

2. **Suba o PostgreSQL** (porta `5434`, para não conflitar com um PostgreSQL local):

   ```bash
   docker compose up -d
   ```

3. **Inicie o back-end** (porta `8080`). O Flyway cria as tabelas automaticamente. O `spring-boot:run` ativa o perfil `dev`:

   ```bash
   cd backend
   ./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
   ```

4. **Inicie o front-end** (porta `5173`) em outro terminal:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. Acesse **http://localhost:5173**.

O Vite encaminha as chamadas `/api` para `http://localhost:8080`, então não é preciso configurar a URL da API em desenvolvimento.

## Banda e convites

1. No primeiro acesso, o administrador abre **Minha banda** e cria a banda da igreja (ex.: *Sara Nossa Terra Taquara*). O nome passa a aparecer no login, no painel e no convite.
2. Na mesma tela ele copia o **link de convite** ou envia pelo WhatsApp.
3. O músico abre o link, cria a própria senha, informa o que toca ou canta e já entra na banda.

O administrador não cadastra músicos nem define senhas. Ele pode editar os dados, as habilidades e ativar ou desativar cada músico.

O cadastro de músicos só funciona por um convite ativo. O administrador pode desativar o link ou gerar um novo; o link anterior deixa de funcionar. Nesta versão existe uma banda por instalação. A coluna `users.band_id` já prepara o sistema para atender várias igrejas no futuro.

## Credenciais de demonstração

Válidas **somente em desenvolvimento**. Com `DEMO_DATA_ENABLED=true` e o banco sem músicos, o sistema cria dados fictícios na primeira inicialização.

| Perfil        | E-mail                 | Senha        |
| ------------- | ---------------------- | ------------ |
| Administrador | `admin@escala.local`   | o valor de `ADMIN_PASSWORD` no `.env` (o `.env.example` traz `troque-esta-senha`) |
| Músico        | `maria@escala.local`   | `musico123`  |
| Músico        | `ana@escala.local`     | `musico123`  |
| Músico        | `joao@escala.local`    | `musico123`  |

Outros músicos de teste: `pedro`, `lucas`, `marcos`, `andre`, `felipe`, `carlos`, `bruno`, `rafael`, `juliana`, `beatriz`, `gabriel` (inativo) — todos `@escala.local` com a senha `musico123`.

Os dados de demonstração incluem:

- 14 músicos com uma ou várias habilidades, alguns no vocal e um inativo. Eles entram na banda quando o administrador a cria.
- A programação do próximo mês e do seguinte, com o período de disponibilidade aberto.
- Um culto desativado.
- Disponibilidades variadas: Carlos e Beatriz ainda não responderam.
- Duas escalas publicadas com repertório e uma em organização.
- 12 músicas no banco.

Para recomeçar do zero, apague o volume do banco:

```bash
docker compose down -v && docker compose up -d
```

## Primeira conta administrativa

Em produção, defina `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` (mínimo de 8 caracteres). Na inicialização, a conta é criada somente se o e-mail ainda não existir; uma conta existente nunca é alterada. O cadastro por convite (`/convite/{código}`) sempre cria usuários com perfil **MUSICIAN**.

Depois do primeiro login, **remova `ADMIN_PASSWORD` do ambiente** e troque a senha pelo botão de chave, ao lado de **Sair**. Enquanto a variável existir, a aplicação registra um aviso a cada inicialização.

## Produção

A aplicação só sobe com um perfil explícito: `dev`, `test` ou `prod`. Um deploy que esquece o perfil falha na hora, em vez de rodar com padrões de desenvolvimento.

- Defina `SPRING_PROFILES_ACTIVE=prod`.
- Defina `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (no mínimo 32 caracteres aleatórios) e `CORS_ALLOWED_ORIGINS`. No perfil `prod` nenhuma delas tem valor padrão: se faltar uma, a aplicação não inicia.
- `DEMO_DATA_ENABLED` é recusado fora do perfil `dev`.
- Atrás do proxy, o IP real e o HTTPS vêm de `X-Forwarded-For` e `X-Forwarded-Proto`. Eles só são aceitos de proxies confiáveis, que por padrão são o loopback e as redes privadas. Se o proxy usar outro endereço, ajuste `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` (expressão regular). Sem isso, o limite de tentativas enxerga um único IP para todos.
- O build do front-end (`npm run build`) já inclui a Content-Security-Policy. O servidor que publicar o front-end deve enviar também `Strict-Transport-Security`, `X-Frame-Options: DENY` e `X-Content-Type-Options: nosniff`.

## Hospedagem

- **Site:** Vercel, com a pasta `frontend/`. O `vercel.json` cuida das rotas e dos cabeçalhos de segurança. Defina `VITE_API_URL` com o endereço do Render.
- **API:** Render, com o `backend/Dockerfile`. A imagem já ativa o perfil `prod` e ajusta a memória da JVM para 512 MB. O plano grátis dorme sem uso, e o site avisa quando o servidor está acordando.
- **Banco:** Supabase, pelo **Session pooler** (IPv4). O Transaction pooler não funciona com o Flyway.
  - **Desligue a Data API do Supabase.** Ela expõe as tabelas do schema `public` por HTTP. O sistema não usa essa API.
- **Backup:** o workflow `Backup do banco` roda toda segunda-feira e guarda um dump criptografado por 90 dias. Ele precisa dos segredos `SUPABASE_DB_URL` e `BACKUP_PASSPHRASE` no GitHub.

## Variáveis de ambiente

Veja `.env.example`. As principais:

| Variável                | Descrição |
| ----------------------- | --------- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Conexão com o PostgreSQL |
| `SPRING_PROFILES_ACTIVE` | `prod` em produção (o `spring-boot:run` usa `dev`) |
| `JWT_SECRET`            | Chave de assinatura dos tokens (mínimo de 32 caracteres). Obrigatória fora de `dev`/`test` |
| `JWT_ACCESS_TTL`        | Validade do login (padrão `12h`) |
| `ADMIN_*`               | Primeira conta administrativa |
| `DEMO_DATA_ENABLED`     | Cria dados fictícios (somente desenvolvimento) |
| `AUTH_RATE_LIMIT`, `AUTH_RATE_WINDOW` | Tentativas de login, cadastro, convite e senha por IP (padrão 10 por minuto) |
| `LOGIN_MAX_FAILURES`, `LOGIN_LOCK_DURATION` | Senhas erradas seguidas por e-mail antes do bloqueio temporário (padrão 5 e `15m`) |
| `CORS_ALLOWED_ORIGINS`  | Origens do front-end permitidas, separadas por vírgula |

## Testes

```bash
cd backend
./mvnw test
```

- `WeeklyProgramTest` (unitário): os dias e horários gerados respeitam a programação oficial.
- `ScheduleServiceIT`: a geração não duplica cultos, e desativar um culto não afeta o outro do mesmo dia. Cultos desativados não aparecem nem aceitam disponibilidade. O sistema diferencia "não respondeu" de "indisponível", e o período fechado bloqueia alterações.
- `ScaleServiceIT`: o músico não repete a mesma função e toca no máximo um instrumento por culto, podendo acumular o vocal; uma escala vazia não é publicada.
- `BandIT`: só existe uma banda; o cadastro exige um convite válido e ativo; gerar um novo link invalida o anterior.
- `SecurityIT`: o cadastro público nunca cria ADMIN, e o músico não acessa as rotas administrativas. O repertório só fica visível para quem está escalado numa escala publicada. O login recusa senha errada e conta desativada.

Os testes de integração sobem um PostgreSQL descartável com Testcontainers, por isso o Docker precisa estar em execução.

## Segurança

- Senhas com BCrypt e login por JWT; perfis ADMIN e MUSICIAN com rotas separadas.
- Toda requisição confere se a conta ainda existe e está ativa: desativar um músico encerra o acesso na hora.
- Login, cadastro, consulta de convite, nova senha e troca de senha têm limite de tentativas por IP.
- Cinco senhas erradas seguidas bloqueiam o e-mail por 15 minutos, mesmo que venham de IPs diferentes.
- Senhas com no mínimo 8 caracteres. Trocar a senha encerra os outros logins abertos; trocar o e-mail exige a senha atual.
- O link de nova senha leva o código depois do `#`. Assim o código nunca chega a servidores nem a logs de acesso.
- A API envia HSTS (com HTTPS), CSP, `Referrer-Policy: no-referrer`, `X-Frame-Options` e `nosniff`, e nunca devolve mensagens internas de erro.
- Eventos de segurança (logins, falhas, bloqueios, senhas, contas e convites) ficam no logger `SECURITY_AUDIT`, com o IP de origem e sem senhas ou códigos.
- O PostgreSQL do Docker Compose só aceita conexões desta máquina (`127.0.0.1`).
- O Dependabot (`.github/dependabot.yml`) avisa sobre atualizações e correções de segurança das dependências.

## Regras principais

- **Programação semanal:** sábado 18:00, domingo 10:00 e 18:00, terça-feira 20:00, no fuso `America/Sao_Paulo`. Gerar o mesmo mês de novo cria apenas o que falta e nunca duplica cultos.
- **Ativar e desativar** é feito por culto. Nada é excluído: escala e repertório são preservados.
- **Disponibilidade:** o músico vê somente os cultos ativos dos meses com período aberto. Ao salvar, os cultos marcados ficam como "disponível" e os demais como "indisponível". Quem nunca salvou aparece como "não respondeu".
- **Vocal** é tratado como um instrumento: aparece nas habilidades, nas disponibilidades e na escala junto com os demais.
- **Escala e repertório** ficam na mesma tela (abas Equipe e Repertório). Cada músico toca no máximo um instrumento por culto; o vocal pode ser acumulado. A escala é salva como rascunho ou publicada. Só os músicos escalados numa escala publicada veem a equipe e o repertório daquele culto.

## Estrutura

```
backend/src/main/java/br/com/escalalouvor/
  auth/          login, cadastro, JWT, conta admin inicial
  user/          usuários e perfil musical
  instrument/    instrumentos
  schedule/      programação mensal e cultos
  availability/  disponibilidade
  band/          banda da igreja e convites
  scale/         escalas e detalhes do culto
  song/          banco de músicas
  repertoire/    repertório por culto
  dashboard/     painéis
  seed/          dados de demonstração
backend/src/main/resources/db/migration/   migrations Flyway
frontend/src/
  api/  auth/  components/  layout/  lib/
  pages/public  pages/musician  pages/admin
```

## Endpoints principais

| Método | Caminho | Perfil |
| ------ | ------- | ------ |
| POST | `/api/auth/login`, `/api/auth/register` (com `inviteCode`) | público |
| GET | `/api/public/band`, `/api/public/invites/{código}` | público |
| GET/POST/PUT | `/api/admin/band`, POST `.../invite/regenerate`, PUT `.../invite` | admin |
| GET | `/api/public/instruments` | público |
| GET/PUT | `/api/me/profile`, PUT `/api/me/password` | músico |
| GET/PUT | `/api/me/availability/{ano}/{mes}` | músico |
| GET | `/api/me/scales`, `/api/me/services/{id}`, `/api/me/dashboard` | músico |
| GET/PUT/PATCH | `/api/admin/musicians` (consulta e edição, sem cadastro) | admin |
| CRUD | `/api/admin/instruments`, `/api/admin/songs` | admin |
| GET/POST | `/api/admin/months/{ano}/{mes}`, `.../generate`, PUT `.../availability-window` | admin |
| PATCH | `/api/admin/services/{id}` (ativar, desativar, observações) | admin |
| GET | `/api/admin/availability/{ano}/{mes}`, `/api/admin/services/{id}/availability` | admin |
| GET/PUT | `/api/admin/services/{id}/scale`, `/api/admin/services/{id}/repertoire` | admin |
