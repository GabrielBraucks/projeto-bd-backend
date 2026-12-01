const { app } = require('./app');
const { env } = require('./config/env');
const { db } = require('./config/database');

async function startServer() {
  try {
    await db.migrate.latest();
    const server = app.listen(env.port, () => {
      console.log(`Servidor rodando na porta ${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await db.destroy();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Falha ao iniciar o servidor:', err);
    process.exit(1);
  }
}

startServer();
