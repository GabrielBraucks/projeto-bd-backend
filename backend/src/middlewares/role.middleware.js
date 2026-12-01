const { AppError } = require('../utils/AppError');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Não autenticado'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(AppError.forbidden('Você não tem permissão para acessar este recurso'));
    }

    return next();
  };
}

module.exports = { requireRole };
