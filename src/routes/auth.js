const express = require('express');
const {PrismaClient} = require('@prisma/client');
const bcrypt = require('bcrypt');

const router = express.Router();
const prisma = new PrismaClient();

router.post('/register', async (req, res) => {
    const { name, email, password} = req.body;

    try {
        
        const existingUser = await bcrypt.hash(password, 8);
        
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword
            }
        });

        return res.status(201).json({
            id: user.id,
            name: user.name,
            email: user.email
            role: user.role
        });

    }catch (error) {

        console.error('Erro ao cadastrar o Usuario:', error);

        return res.status(500).json({
            error: 'Erro ao cadastrar o Usuario.'
        });
    }
});

module.exports = router;