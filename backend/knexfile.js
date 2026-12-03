const path = require('path');
const { env } = require('./src/config/env');

const isSqlite = env.dbClient === 'better-sqlite3' || env.dbClient === 'sqlite3';

function buildConnection() {
  if (isSqlite) {
    return {
      filename: path.resolve(__dirname, env.dbFilename),
    };
  }

  if (env.databaseUrl) {
    return env.databaseUrl;
  }

  return {
    host: env.dbHost,
    port: env.dbPort,
    user: env.dbUser,
    password: env.dbPassword,
    database: env.dbName,
    charset: 'utf8mb4',
  };
}

function buildPool() {
  if (isSqlite) {
    return {
      afterCreate: (conn, done) => {
        conn.pragma('foreign_keys = ON');
        done(null, conn);
      },
    };
  }

  return {
    min: 2,
    max: 10,
  };
}

const baseConfig = {
  client: env.dbClient,
  connection: buildConnection(),
  ...(isSqlite ? { useNullAsDefault: true } : {}),
  pool: buildPool(),
  migrations: {
    directory: path.resolve(__dirname, 'src/database/migrations'),
  },
  seeds: {
    directory: path.resolve(__dirname, 'src/database/seeds'),
  },
};

module.exports = {
  development: baseConfig,

  test: {
    client: 'better-sqlite3',
    connection: {
      filename: ':memory:',
    },
    useNullAsDefault: true,
    pool: {
      min: 1,
      max: 1,
      afterCreate: (conn, done) => {
        conn.pragma('foreign_keys = ON');
        done(null, conn);
      },
    },
    migrations: {
      directory: path.resolve(__dirname, 'src/database/migrations'),
    },
    seeds: {
      directory: path.resolve(__dirname, 'src/database/seeds'),
    },
  },

  production: baseConfig,
};
