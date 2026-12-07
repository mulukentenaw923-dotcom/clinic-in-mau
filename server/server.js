require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');
const connectDatabase = require('./config/db');
const configureRealtime = require('./utils/realtime');
const { notFound, errorHandler } = require('./middleware/errors');

const routeModules = [
  ['/api/auth', './routes/authRoutes'],
  ['/api/students', './routes/studentRoutes'],
  ['/api/visits', './routes/visitRoutes'],
  ['/api/queue', './routes/queueRoutes'],
  ['/api/clinical', './routes/clinicalRoutes'],
  ['/api/labs', './routes/labRoutes'],
  ['/api/pharmacy', './routes/pharmacyRoutes'],
  ['/api/inventory', './routes/inventoryRoutes'],
  ['/api/reports', './routes/reportRoutes']
];

function createApp() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters');
  }
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());

  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origin is not allowed by CORS'));
    },
    credentials: true
  }));
  app.use(express.json({ limit: '1mb' }));
  morgan.token('safe-url', req => req.path);
  app.use(morgan(':method :safe-url :status :response-time ms'));
  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  for (const [path, modulePath] of routeModules) {
    app.use(path, require(modulePath));
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

async function start() {
  const app = createApp();
  await connectDatabase();
  const server = http.createServer(app);
  const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').map(origin => origin.trim()).filter(Boolean);
  const io = new Server(server, {
    cors: { origin: allowedOrigins, credentials: true }
  });
  configureRealtime(io);
  app.set('io', io);

  const port = Number(process.env.PORT) || 5000;
  server.listen(port, () => console.log(`Clinic API listening on port ${port}`));

  const shutdown = signal => {
    console.log(`${signal} received; closing server`);
    io.close(async () => {
      const mongoose = require('mongoose');
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  start().catch(error => {
    console.error('Unable to start Clinic API:', error);
    process.exit(1);
  });
}

module.exports = { createApp };
