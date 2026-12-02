# API de Reserva de Salas

Projeto da disciplina de Desenvolvimento de API Backend (Fase 3).
API REST para cadastro de usuários, gerenciamento de salas e reservas por horário.

## Tecnologias
- Node.js e Express
- Prisma ORM com SQLite
- Zod (validação)
- bcryptjs (hash de senha)
- jsonwebtoken (autenticação JWT)

## Como rodar

1. Instale as dependências:
```bash
npm install
```

2. Crie o arquivo `.env` na raiz do projeto:
```env
DATABASE_URL="file:./dev.db"
PORT=3000
JWT_SECRET="sua_chave_secreta"
```

3. Rode as migrations e o seed inicial (cria usuário admin e salas de exemplo):
```bash
npx prisma migrate dev
npm run seed
```

4. Inicie o servidor:
```bash
npm run dev
```

A API vai rodar em `http://localhost:3000`.

5. Para rodar os testes:
```bash
npm test
```

## Rotas

As rotas privadas exigem o header `Authorization: Bearer <token>`.

| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | Pública | Cadastra um usuário |
| `POST` | `/api/login` | Pública | Faz login e retorna o token JWT |
| `GET` | `/api/rooms` | Pública | Lista salas com paginação (`?page=1&size=10`) |
| `GET` | `/api/rooms/:id` | Pública | Busca uma sala pelo ID |
| `POST` | `/api/rooms` | Admin | Cadastra uma nova sala |
| `PUT` | `/api/rooms/:id` | Admin | Atualiza os dados de uma sala |
| `DELETE` | `/api/rooms/:id` | Admin | Remove uma sala (`204`) |
| `POST` | `/api/reservations` | Autenticado | Cria uma reserva validando datas e conflito |

### Exemplos de requisição

**Cadastro (`POST /api/register`):**
```json
{
  "name": "Gustavo",
  "email": "gustavo@teste.com",
  "password": "123456"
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
