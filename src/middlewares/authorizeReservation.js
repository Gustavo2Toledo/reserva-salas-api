const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function authorizeReservation(req, res, next) {
    try {
        const { id } = req.params;

        const reservation = await prisma.reservation.findUnique({
            where: { id }
        });

        if (!reservation) {
            return res.status(404).json({
                status: 404,
                message: 'Reserva não encontrada.'
            });
        }

        if (
            reservation.userId !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({
                status: 403,
                message: 'Você não tem permissão para cancelar esta reserva.'
            });
        }

        // Guarda a reserva encontrada para a rota seguinte.
        req.reservation = reservation;

        return next();
    } catch (error) {
        console.error('Erro ao autorizar reserva:', error);

        return res.status(500).json({
            status: 500,
            message: 'Erro ao verificar autorização da reserva.'
        });
    }
}

module.exports = authorizeReservation;