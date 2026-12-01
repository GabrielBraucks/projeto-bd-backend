const path = require('path');
const { env } = require('./src/config/env');

module.exports = {
  development: {
    client: env.dbClient,
    connection: {
      filename: path.resolve(__dirname, env.dbFilename),
    },
    useNullAsDefault: true,
    pool: {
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

  production: {
    client: env.dbClient,
    connection: env.databaseUrl || {
      filename: path.resolve(__dirname, env.dbFilename),
    },
    useNullAsDefault: true,
    pool: {
      afterCreate: (conn, done) => {
        if (env.dbClient === 'better-sqlite3') {
          conn.pragma('foreign_keys = ON');
        }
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
};
