const { execSync } = require('child_process');

process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'chave_teste';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const app = require('../src/app');

const prisma = new PrismaClient();

let tokenAdmin;
let tokenUser;
let salaId;
let reservaId;

beforeAll(async () => {
  execSync('npx prisma db push --skip-generate', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore'
  });

  await prisma.reservation.deleteMany();
  await prisma.room.deleteMany();
  await prisma.user.deleteMany();

  const senhaAdmin = await bcrypt.hash('admin123', 8);
  await prisma.user.create({
    data: {
      name: 'Admin Teste',
      email: 'admin@teste.com',
      password: senhaAdmin,
      role: 'admin'
    }
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Testes basicos da API de Reserva de Salas', () => {
  test('cadastro e login com JWT sem expor a senha', async () => {
    const regRes = await request(app)
      .post('/api/register')
      .send({
        name: 'Aluno Teste',
        email: 'aluno@teste.com',
        password: '123'
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.password).toBeUndefined();

    const loginErro = await request(app)
      .post('/api/login')
      .send({
        email: 'aluno@teste.com',
        password: 'errada'
      });

    expect(loginErro.status).toBe(401);

    const loginUser = await request(app)
      .post('/api/login')
      .send({
        email: 'aluno@teste.com',
        password: '123'
      });

    expect(loginUser.status).toBe(200);
    expect(loginUser.body.token).toBeDefined();
    tokenUser = loginUser.body.token;

    const loginAdmin = await request(app)
      .post('/api/login')
      .send({
        email: 'admin@teste.com',
        password: 'admin123'
      });

    expect(loginAdmin.status).toBe(200);
    tokenAdmin = loginAdmin.body.token;
  });

  test('bloqueia criar sala sem token (401) e com usuario comum (403)', async () => {
    const semToken = await request(app)
      .post('/api/rooms')
      .send({ name: 'Lab 1', capacity: 20, location: 'Bloco A' });

    expect(semToken.status).toBe(401);

    const comoUser = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${tokenUser}`)
      .send({ name: 'Lab 1', capacity: 20, location: 'Bloco A' });

    expect(comoUser.status).toBe(403);
  });

  test('admin cria sala (201) e listagem paginada funciona (200)', async () => {
    const criar = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ name: 'Lab 1', capacity: 25, location: 'Bloco B' });

    expect(criar.status).toBe(201);
    salaId = criar.body.id;

    const listar = await request(app).get('/api/rooms?page=1&size=10');

    expect(listar.status).toBe(200);
    expect(listar.body.length).toBe(1);
  });

  test('cria reserva (201) e bloqueia conflito de horario (409)', async () => {
    const ok = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${tokenUser}`)
      .send({
        roomId: salaId,
        start: '2026-12-15T14:00:00.000Z',
        end: '2026-12-15T16:00:00.000Z',
        reason: 'Estudo em grupo'
      });

    expect(ok.status).toBe(201);
    reservaId = ok.body.id;

    const conflito = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        roomId: salaId,
        start: '2026-12-15T15:00:00.000Z',
        end: '2026-12-15T17:00:00.000Z',
        reason: 'Outra aula'
      });

    expect(conflito.status).toBe(409);
    expect(conflito.body.status).toBe(409);
  });

  test('retorna 422 se horario de fim for antes do inicio', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${tokenUser}`)
      .send({
        roomId: salaId,
        start: '2026-12-16T16:00:00.000Z',
        end: '2026-12-16T14:00:00.000Z',
        reason: 'Horario errado'
      });

    expect(res.status).toBe(422);
    expect(res.body.errors).toBeDefined();
  });

  test('consulta reservas e controla permissao no cancelamento (403 e 204)', async () => {
    const minhas = await request(app)
      .get('/api/reservations/me')
      .set('Authorization', `Bearer ${tokenUser}`);

    expect(minhas.status).toBe(200);
    expect(minhas.body.length).toBe(1);

    const daSala = await request(app)
      .get(`/api/rooms/${salaId}/reservations?date=2026-12-15`)
      .set('Authorization', `Bearer ${tokenUser}`);

    expect(daSala.status).toBe(200);
    expect(daSala.body.length).toBe(1);
    expect(daSala.body[0].user.password).toBeUndefined();

    await request(app)
      .post('/api/register')
      .send({ name: 'Outro', email: 'outro@teste.com', password: '123' });

    const loginOutro = await request(app)
      .post('/api/login')
      .send({ email: 'outro@teste.com', password: '123' });

    const cancelOutro = await request(app)
      .delete(`/api/reservations/${reservaId}`)
      .set('Authorization', `Bearer ${loginOutro.body.token}`);

    expect(cancelOutro.status).toBe(403);

    const cancelDono = await request(app)
      .delete(`/api/reservations/${reservaId}`)
      .set('Authorization', `Bearer ${tokenUser}`);

    expect(cancelDono.status).toBe(204);
  });
});
