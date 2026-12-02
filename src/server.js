require('dotenv').config();

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET não está configurada.');
}

const express = require('express');
const roomsRouter = require('./routes/rooms');
const authRouter = require('./routes/auth');

const app = express();

app.use(express.json());
app.use('/api/rooms', roomsRouter);
app.use('/api', authRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});