const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { env } = require('./config/env');
const { notFoundMiddleware, errorMiddleware } = require('./middlewares/error.middleware');

const authRoutes = require('./modules/auth/auth.routes');
const usersRoutes = require('./modules/users/users.routes');
const musiciansRoutes = require('./modules/musicians/musicians.routes');
const instrumentsRoutes = require('./modules/instruments/instruments.routes');
const songsRoutes = require('./modules/songs/songs.routes');
const repertoiresRoutes = require('./modules/repertoires/repertoires.routes');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

if (env.nodeEnv !== 'test') {
  const apiLimiter = rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'Limite de requisições atingido. Tente novamente mais tarde.',
          details: [],
        },
      });
    },
  });
  app.use('/api', apiLimiter);
}

app.get('/health', (req, res) => {
  res.status(200).json({ data: { status: 'ok' } });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/musicians', musiciansRoutes);
app.use('/api/v1/instruments', instrumentsRoutes);
app.use('/api/v1/songs', songsRoutes);
app.use('/api/v1/repertoires', repertoiresRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = { app };
