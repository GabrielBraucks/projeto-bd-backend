class AppError extends Error {
  constructor(statusCode, code, message, details = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static badRequest(message, details = [], code = 'BAD_REQUEST') {
    return new AppError(400, code, message, details);
  }

  static unauthorized(message = 'Não autenticado', code = 'UNAUTHORIZED') {
    return new AppError(401, code, message);
  }

  static forbidden(message = 'Acesso negado', code = 'FORBIDDEN') {
    return new AppError(403, code, message);
  }

  static notFound(message = 'Registro não encontrado', code = 'NOT_FOUND') {
    return new AppError(404, code, message);
  }

  static conflict(message = 'Conflito de dados', code = 'CONFLICT', details = []) {
    return new AppError(409, code, message, details);
  }
}

module.exports = { AppError };
