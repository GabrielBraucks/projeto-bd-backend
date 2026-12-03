const { ZodError } = require('zod');
const { AppError } = require('../utils/AppError');
const { env } = require('../config/env');

function notFoundMiddleware(req, res, next) {
  next(AppError.notFound(`Rota ${req.method} ${req.originalUrl} não encontrada`, 'ROUTE_NOT_FOUND'));
}

function errorMiddleware(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details || [],
      },
    });
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos',
        details,
      },
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Corpo da requisição JSON malformado',
        details: [],
      },
    });
  }

  if (
    err &&
    (err.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
      err.code === 'ER_DUP_ENTRY' ||
      err.errno === 1062)
  ) {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'Registro duplicado',
        details: [],
      },
    });
  }

  if (
    err &&
    (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY' ||
      err.code === 'ER_NO_REFERENCED_ROW_2' ||
      err.code === 'ER_ROW_IS_REFERENCED_2' ||
      err.code === 'ER_NO_REFERENCED_ROW' ||
      err.code === 'ER_ROW_IS_REFERENCED' ||
      err.errno === 1451 ||
      err.errno === 1452)
  ) {
    return res.status(409).json({
      error: {
        code: 'FOREIGN_KEY_CONFLICT',
        message: 'Operação bloqueada por vínculo com outros registros',
        details: [],
      },
    });
  }

  if (err && err.errno === 19) {
    const msg = String(err.message || '');
    if (msg.includes('UNIQUE')) {
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Registro duplicado',
          details: [],
        },
      });
    }
    if (msg.includes('FOREIGN KEY')) {
      return res.status(409).json({
        error: {
          code: 'FOREIGN_KEY_CONFLICT',
          message: 'Operação bloqueada por vínculo com outros registros',
          details: [],
        },
      });
    }
  }

  if (env.nodeEnv !== 'test') {
    console.error('[Error]', err);
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno do servidor',
      details: [],
    },
  });
}

module.exports = { notFoundMiddleware, errorMiddleware };
