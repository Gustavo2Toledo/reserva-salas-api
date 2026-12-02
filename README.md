# API de Reserva de Salas

Projeto da disciplina de Desenvolvimento de API Backend (Fase 3).
API REST para cadastro de usuários, gerenciamento de salas e reservas por horário.

## Tecnologias
- Node.js e Express
- Prisma ORM com SQLite
- Zod (validação)
- bcryptjs (hash de senha)
- jsonwebtoken (autenticação JWT)
- Jest e Supertest (testes)

## Como baixar e rodar do zero

1. Clone o repositório e entre na pasta:
```bash
git clone https://github.com/Gustavo2Toledo/reserva-salas-api.git
cd reserva-salas-api
```

2. Instale as dependências:
```bash
npm install
```

3. Crie o arquivo `.env` na raiz do projeto:
```env
DATABASE_URL="file:./dev.db"
PORT=3000
JWT_SECRET="sua_chave_secreta"
```

4. Rode as migrations e o seed inicial:
```bash
npx prisma migrate dev
npm run seed
```

O seed já cria 3 salas e o usuário admin padrão:
- **E-mail:** `admin@teste.com`
- **Senha:** `admin123`

5. Inicie o servidor:
```bash
npm run dev
```

A API vai rodar em `http://localhost:3000`.

## Como testar

### 1. Testes automatizados (Jest + Supertest)
Roda os 6 testes principais em um banco de teste separado (`prisma/test.db`), sem alterar os dados do `dev.db`:
```bash
npm test
```

### 2. Testar a API ao vivo (Postman, Insomnia ou terminal)
Com o servidor rodando (`npm run dev`), o passo a passo para testar o fluxo completo é:

1. **Login como admin** (`POST /api/login`) com `admin@teste.com` e `admin123`. Copie o `token` retornado.
2. **Listar salas** (`GET /api/rooms?page=1&size=10`) para pegar o `id` de uma sala.
3. **Criar uma sala** (`POST /api/rooms`) enviando o header `Authorization: Bearer <token_admin>`.
4. **Cadastrar um usuário comum** (`POST /api/register`) e fazer login com ele (`POST /api/login`) para pegar o token de usuário comum.
5. **Testar permissão `403`**: tentar criar sala (`POST /api/rooms`) usando o token de usuário comum.
6. **Criar uma reserva** (`POST /api/reservations`) com uma data futura, passando o `roomId` e o token no header `Authorization: Bearer <token>`.
7. **Testar conflito `409`**: enviar outra reserva para a mesma sala no mesmo horário.
8. **Consultar reservas**: testar `GET /api/reservations/me` e `GET /api/rooms/:id/reservations?date=2026-12-10`.
9. **Cancelar reserva**: testar `DELETE /api/reservations/:id` com outro usuário (`403`) e depois com o dono ou admin (`204`).

## Rotas

As rotas privadas exigem o header `Authorization: Bearer <token>`.

| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | Pública | Cadastra um usuário |
| `POST` | `/api/login` | Pública | Faz login e retorna o token JWT |
| `GET` | `/api/rooms` | Pública | Lista salas com paginação (`?page=1&size=10`) |
| `GET` | `/api/rooms/:id` | Autenticado | Busca uma sala pelo ID |
| `GET` | `/api/rooms/:id/reservations` | Autenticado | Lista reservas da sala (opcional `?date=YYYY-MM-DD`) |
| `POST` | `/api/rooms` | Admin | Cadastra uma nova sala |
| `PUT` | `/api/rooms/:id` | Admin | Atualiza os dados de uma sala |
| `DELETE` | `/api/rooms/:id` | Admin | Remove uma sala (`204`) |
| `POST` | `/api/reservations` | Autenticado | Cria uma reserva validando datas e conflito |
| `GET` | `/api/reservations/me` | Autenticado | Lista as reservas do usuário logado |
| `DELETE` | `/api/reservations/:id` | Dono ou Admin | Cancela uma reserva (`204`) |

### Exemplos de corpo JSON

**Cadastro (`POST /api/register`):**
```json
{
  "name": "Gustavo",
  "email": "gustavo@teste.com",
  "password": "123456"
}
```

**Login (`POST /api/login`):**
```json
{
  "email": "admin@teste.com",
  "password": "admin123"
}
```

**Criar sala (`POST /api/rooms`):**
```json
{
  "name": "Lab 01",
  "capacity": 30,
  "location": "Bloco B"
}
```

**Criar reserva (`POST /api/reservations`):**
```json
{
  "roomId": "id-da-sala",
  "start": "2026-12-10T14:00:00.000Z",
  "end": "2026-12-10T16:00:00.000Z",
  "reason": "Aula pratica"
}
```
