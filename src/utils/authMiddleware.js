
const { verifyToken } = require('./jwt');

function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            error: 'Token não informado.'
        });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            error: 'Formato do token inválido.'
        });
    }

    try {
        const decoded = verifyToken(token);

        req.user = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            error: 'Token inválido ou expirado.'
        });
    }
}

module.exports = authMiddleware;
