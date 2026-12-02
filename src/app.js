const express = require('express');
const roomsRouter = require('./routes/rooms');
const authRouter = require('./routes/auth');
const reservationsRouter = require('./routes/reservations');

const app = express();

app.use(express.json());
app.use('/api/rooms', roomsRouter);
app.use('/api', authRouter);
app.use('/api/reservations', reservationsRouter);

module.exports = app;
