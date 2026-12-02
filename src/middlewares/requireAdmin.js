function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            status: 403,
            message: 'Acesso restrito a administradores.'
        });
    }

    next();
}

module.exports = requireAdmin;