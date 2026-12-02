const jwt = require('jsonwebtoken');

function auth(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            status: 401,
            message: 'Token não informado.'
        });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            status: 401,
            message: 'Formato do token inválido.'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const userId = decoded.sub || decoded.id;
        req.user = { id: userId, role: decoded.role };

        next();
    } catch (error) {
        return res.status(401).json({
            status: 401,
            message: 'Token inválido ou expirado.'
        });
    }
}

module.exports = auth;