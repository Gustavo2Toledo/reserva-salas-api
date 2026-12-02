const express = require('express');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middlewares/auth');
const requireAdmin = require('../middlewares/requireAdmin');

const router = express.Router();
const prisma = new PrismaClient();

// LISTAR SALAS (pública)
router.get('/', async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const size = Math.min(Math.max(parseInt(req.query.size) || 10, 1), 100);

  try {
    const rooms = await prisma.room.findMany({
      skip: (page - 1) * size,
      take: size,
      orderBy: {
        createdAt: 'desc'
      }
    });

    return res.status(200).json(rooms);
  } catch (error) {
    console.error('Erro ao buscar salas:', error);
    return res.status(500).json({
      status: 500,
      message: 'Erro ao buscar salas.'
    });
  }
});

// LISTAR RESERVAS DE UMA SALA POR DATA
router.get('/:id/reservations', auth, async (req, res) => {
  const { id } = req.params;
  const { date } = req.query;

  try {
    // 1. Verificar se a sala existe
    const room = await prisma.room.findUnique({
      where: { id }
    });

    if (!room) {
      return res.status(404).json({
        status: 404,
        message: 'Sala não encontrada.'
      });
    }

    // 2. Validar a data, se informada
    let startOfDay;
    let endOfDay;

    if (date !== undefined) {
      const validFormat =
        typeof date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(date);

      const parsedDate = validFormat
        ? new Date(`${date}T00:00:00.000Z`)
        : null;

      const validDate =
        parsedDate &&
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date;

      if (!validDate) {
        return res.status(422).json({
          status: 422,
          message: 'Data inválida.',
          errors: [
            {
              field: 'date',
              message: 'Informe uma data válida no formato YYYY-MM-DD.'
            }
          ]
        });
      }

      startOfDay = parsedDate;
      endOfDay = new Date(parsedDate);
      endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
    }

    // 3. Buscar as reservas
    const reservations = await prisma.reservation.findMany({
      where: {
        roomId: id,

        ...(date !== undefined && {
          start: {
            gte: startOfDay,
            lt: endOfDay
          }
        })
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: {
        start: 'asc'
      }
    });

    return res.status(200).json(reservations);
  } catch (error) {
    console.error('Erro ao buscar reservas da sala:', error);

    return res.status(500).json({
      status: 500,
      message: 'Erro ao buscar reservas da sala.'
    });
  }
});

// BUSCAR SALA POR ID (protegida)
router.get('/:id', auth, async (req, res) => {
  const { id } = req.params;

  try {
    const room = await prisma.room.findUnique({
      where: { id }
    });

    if (!room) {
      return res.status(404).json({
        status: 404,
        message: 'Sala não encontrada.'
      });
    }

    return res.status(200).json(room);
  } catch (error) {
    console.error('Erro ao buscar sala:', error);
    return res.status(500).json({
      status: 500,
      message: 'Erro ao buscar sala.'
    });
  }
});

// CADASTRAR SALA (somente admin)
router.post('/', auth, requireAdmin, async (req, res) => {
  const { name, capacity, location } = req.body;
  const parsedCapacity = Number(capacity);
  const errors = [];

  if (typeof name !== 'string' || !name.trim()) {
    errors.push({ field: 'name', message: 'Nome é obrigatório.' });
  }

  if (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0) {
    errors.push({
      field: 'capacity',
      message: 'Capacidade deve ser um inteiro positivo.'
    });
  }

  if (typeof location !== 'string' || !location.trim()) {
    errors.push({ field: 'location', message: 'Local é obrigatório.' });
  }

  if (errors.length > 0) {
    return res.status(422).json({
      status: 422,
      message: 'Dados inválidos.',
      errors
    });
  }

  try {
    const room = await prisma.room.create({
      data: {
        name: name.trim(),
        capacity: parsedCapacity,
        location: location.trim()
      }
    });

    return res.status(201).json(room);
  } catch (error) {
    console.error('Erro ao criar a sala:', error);
    return res.status(500).json({
      status: 500,
      message: 'Erro ao criar a sala.'
    });
  }
});

// ATUALIZAR SALA (somente admin)
router.put('/:id', auth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, capacity, location } = req.body;

  const parsedCapacity =
    capacity !== undefined ? Number(capacity) : undefined;
  const errors = [];

  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    errors.push({ field: 'name', message: 'Nome inválido.' });
  }

  if (
    capacity !== undefined &&
    (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0)
  ) {
    errors.push({
      field: 'capacity',
      message: 'Capacidade deve ser um inteiro positivo.'
    });
  }

  if (
    location !== undefined &&
    (typeof location !== 'string' || !location.trim())
  ) {
    errors.push({ field: 'location', message: 'Local inválido.' });
  }

  if (
    name === undefined &&
    capacity === undefined &&
    location === undefined
  ) {
    errors.push({
      field: 'body',
      message: 'Informe pelo menos um campo para atualização.'
    });
  }

  if (errors.length > 0) {
    return res.status(422).json({
      status: 422,
      message: 'Dados inválidos.',
      errors
    });
  }

  try {
    const existingRoom = await prisma.room.findUnique({
      where: { id }
    });

    if (!existingRoom) {
      return res.status(404).json({
        status: 404,
        message: 'Sala não encontrada.'
      });
    }

    const room = await prisma.room.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(capacity !== undefined && { capacity: parsedCapacity }),
        ...(location !== undefined && { location: location.trim() })
      }
    });

    return res.status(200).json(room);
  } catch (error) {
    console.error('Erro ao atualizar sala:', error);
    return res.status(500).json({
      status: 500,
      message: 'Erro ao atualizar sala.'
    });
  }
});

// EXCLUIR SALA (somente admin)
router.delete('/:id', auth, requireAdmin, async (req, res) => {
  const { id } = req.params;

  try {
    const existingRoom = await prisma.room.findUnique({
      where: { id }
    });

    if (!existingRoom) {
      return res.status(404).json({
        status: 404,
        message: 'Sala não encontrada.'
      });
    }

    await prisma.room.delete({
      where: { id }
    });

    return res.status(204).send();
  } catch (error) {
    console.error('Erro ao excluir sala:', error);
    return res.status(500).json({
      status: 500,
      message: 'Erro ao excluir sala.'
    });
  }
});

module.exports = router;