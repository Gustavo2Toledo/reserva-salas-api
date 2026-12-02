# API de Reserva de Salas

API para cadastro de usuários, gerenciamento de salas e reservas de salas ou laboratórios.
Projeto acadêmico desenvolvido com Node.js e Express.

## Tecnologias

- Node.js e Express
- SQLite e Prisma ORM
- Prisma Migrate
- Zod para validação
- bcryptjs para hash de senhas
- JSON Web Token (JWT) para autenticação

## Configuração local

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Crie um arquivo `.env` na raiz do projeto, ao lado de `package.json`:

   ```env
   DATABASE_URL="file:./dev.db"
   JWT_SECRET="substitua-por-um-segredo-aleatorio-local"
   ```

   Use um segredo longo e aleatório para `JWT_SECRET`. Não compartilhe nem versione o `.env`.

3. Crie ou atualize o banco com as migrations:

   ```bash
   npx prisma migrate dev
   ```

4. (Opcional) Popule o banco com o administrador e as salas iniciais:

   ```bash
   npm run seed
   ```

   **Atenção:** o seed atual apaga reservas, salas e usuários existentes antes de recriar os dados iniciais. Use-o somente em um banco de desenvolvimento que possa ser reinicializado.

5. Inicie o servidor:

   ```bash
   npm run dev
   ```

   Por padrão, a API fica disponível em `http://localhost:3000`.

## Estado da implementação

### Implementado

- Modelos `User`, `Room` e `Reservation`, com relações Prisma e chaves estrangeiras.
- Migration inicial para SQLite.
- CRUD de salas, incluindo busca por ID, validação básica e paginação por `page` e `size`.
- Seed do administrador com senha armazenada como hash.
- Cadastro `POST /api/register`, com validação Zod, verificação de e-mail duplicado e hash da senha.
- Login `POST /api/login`, com comparação de hash e emissão de JWT com validade de uma hora.
- Erros de validação, cadastro e login seguem o formato `{ "status": ..., "message": ... }`; erros de validação também incluem `errors`.

### Rotas e pendências

| Método | Rota | Estado |
| :--- | :--- | :--- |
| `POST` | `/api/register` | Implementada |
| `POST` | `/api/login` | Implementada; devolve JWT |
| `GET` | `/api/rooms?page=1&size=10` | Implementada e pública |
| `POST` | `/api/rooms` | CRUD implementado; falta exigir papel `admin` |
| `PUT` | `/api/rooms/:id` | CRUD implementado; falta exigir papel `admin` |
| `DELETE` | `/api/rooms/:id` | CRUD implementado; falta exigir papel `admin` e alinhar a resposta para `204` |
| `GET` | `/api/rooms/:id` | Implementada como rota adicional; falta decidir se será removida ou protegida |
| `GET` | `/api/rooms/:id/reservations?date=2026-11-20` | Pendente |
| `POST` | `/api/reservations` | Pendente |
| `GET` | `/api/reservations/me` | Pendente |
| `DELETE` | `/api/reservations/:id` | Pendente |

## O que falta para cumprir todo o escopo

- Criar middleware que valide o JWT recebido em `Authorization: Bearer <token>`.
- Proteger todas as rotas, exceto `POST /api/register`, `POST /api/login` e `GET /api/rooms`.
- Criar autorização `requireAdmin` para criar, atualizar e excluir salas.
- Implementar as rotas de reservas e associar cada reserva à sala e ao usuário autenticado.
- Validar que o fim seja posterior ao início e que a reserva não esteja no passado; retornar `422` quando inválida.
- Impedir sobreposição de reservas para a mesma sala. Há conflito quando `novo_inicio < fim_existente` e `novo_fim > inicio_existente`; retornar `409`.
- Permitir cancelamento apenas ao dono da reserva ou a um administrador; retornar `403` para os demais.
- Padronizar também os erros das rotas de salas para `{ "status": ..., "message": ... }` e incluir `errors` nos erros de validação.
- Criar de quatro a seis testes de API com Supertest e um banco de teste.

Não há rota de logout prevista: o cliente descarta o token, que permanece válido até expirar.
