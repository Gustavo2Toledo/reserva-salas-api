const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const auth = require('../middlewares/auth');

const router = express.Router();
const prisma = new PrismaClient();

const reservationSchema = z.object({
  roomId: z.string().trim().min(1, 'Informe a sala.'),
  start: z.string().trim().min(1, 'Informe a data e hora de início.'),
  end: z.string().trim().min(1, 'Informe a data e hora de término.'),
  reason: z.string().trim().min(1, 'Informe o motivo da reserva.')
});

function sendValidationError(res, zodError) {
  const errors = zodError.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message
  }));

  return res.status(422).json({
    status: 422,
    message: 'Dados inválidos.',
    errors
  });
}

// Listar reservas do usuário logado
router.get('/me', auth, async (req, res) => {
  try {
    const reservations = await prisma.reservation.findMany({
      where: {
        userId: req.user.id
      },
      include: {
        room: true
      },
      orderBy: {
        start: 'asc'
      }
    });

    return res.status(200).json(reservations);
  } catch (error) {
    console.error('Erro ao listar reservas:', error);

    return res.status(500).json({
      status: 500,
      message: 'Erro ao listar reservas.'
    });
  }
});

router.post('/', auth, async (req, res) => {
  const result = reservationSchema.safeParse(req.body ?? {});

  if (!result.success) {
    return sendValidationError(res, result.error);
  }

  const { roomId, start, end, reason } = result.data;
  const inicio = new Date(start);
  const fim = new Date(end);
  const errors = [];

  if (Number.isNaN(inicio.getTime())) {
    errors.push({ field: 'start', message: 'Data de início inválida.' });
  }

  if (Number.isNaN(fim.getTime())) {
    errors.push({ field: 'end', message: 'Data de término inválida.' });
  }

  if (errors.length > 0) {
    return res.status(422).json({
      status: 422,
      message: 'Dados inválidos.',
      errors
    });
  }

  if (fim <= inicio) {
    errors.push({
      field: 'end',
      message: 'O horário de término deve ser posterior ao início.'
    });
  }

  if (inicio < new Date()) {
    errors.push({
      field: 'start',
      message: 'A reserva não pode ser feita no passado.'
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

    const room = await prisma.room.findUnique({
      where: { id: roomId }
    });

    if (!room) {
      return res.status(404).json({
        status: 404,
        message: 'Sala não encontrada.'
      });
    }

    const conflito = await prisma.reservation.findFirst({
      where: {
        roomId,
        AND: [
          { start: { lt: fim } },
          { end: { gt: inicio } }
        ]
      }
    });

    if (conflito) {
      return res.status(409).json({
        status: 409,
        message: 'A sala já está reservada nesse horário.'
      });
    }

    const reservation = await prisma.reservation.create({
      data: {
        roomId,
        userId: req.user.id,
        start: inicio,
        end: fim,
        reason
      }
    });

    return res.status(201).json(reservation);
  } catch (error) {
    console.error('Erro ao criar reserva:', error);
    return res.status(500).json({
      status: 500,
      message: 'Erro ao criar reserva.'
    });
  }
});

const authorizeReservation = require(
  '../middlewares/authorizeReservation'
);

// Cancelar reserva
router.delete(
  '/:id',
  auth,
  authorizeReservation,
  async (req, res) => {
    try {
      await prisma.reservation.delete({
        where: {
          id: req.params.id
        }
      });

      return res.status(204).send();
    } catch (error) {
      console.error('Erro ao cancelar reserva:', error);

      return res.status(500).json({
        status: 500,
        message: 'Erro ao cancelar reserva.'
      });
    }
  }
);

module.exports = router;
