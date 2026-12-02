const express = require('express');
const {PrismaClient} = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');

const router = express.Router();
const prisma = new PrismaClient();


const registerSchema = z.object({
    name: z.string().trim().min(1, 'Informe o nome.'),
    email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
    password: z.string().min(1, 'Informe a senha.')
});

const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email('Informe um email válido.'),
    password: z.string().min(1, 'Informe a senha.')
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
};


router.post('/register', async (req, res) => {
    const result = registerSchema.safeParse(req.body ?? {});

  if (!result.success) {
    return sendValidationError(res, result.error);
  }

  const { name, email, password } = result.data;

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(409).json({
        status: 409,
        message: 'O e-mail já foi cadastrado.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 8);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    return res.status(201).json(user);
  } catch (error) {
    if (error?.code === 'P2002') {
      return res.status(409).json({
        status: 409,
        message: 'O e-mail já foi cadastrado.'
      });
    }

    console.error('Erro ao cadastrar o usuário:', error);

    return res.status(500).json({
      status: 500,
      message: 'Erro ao cadastrar o usuário.'
    });
  }
});


router.post('/login', async (req, res) => {
  const result = loginSchema.safeParse(req.body ?? {});

  if (!result.success) {
    return sendValidationError(res, result.error);
  }

  const { email, password } = result.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({
        status: 401,
        message: 'O e-mail ou senha são inválidos.'
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({
        status: 401,
        message: 'O e-mail ou senha são inválidos.'
      });
    }

    const token = jwt.sign(
      { role: user.role },
      process.env.JWT_SECRET,
      {
        subject: user.id,
        expiresIn: '1h'
      }
    );

    return res.status(200).json({
      token,
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Erro ao fazer login:', error);

    return res.status(500).json({
      status: 500,
      message: 'Erro ao fazer login.'
    });
  }
});

module.exports = router;