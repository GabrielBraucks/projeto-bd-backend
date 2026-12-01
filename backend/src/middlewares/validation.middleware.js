const { AppError } = require('../utils/AppError');

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
}

/**
 * Aceita um schema Zod diretamente (para validar req.body)
 * ou um objeto { body?, query?, params? } com schemas Zod.
 */
function validate(schemas) {
  return (req, res, next) => {
    const targetSchemas =
      schemas && typeof schemas.safeParse === 'function'
        ? { body: schemas }
        : schemas || {};

    const details = [];

    if (targetSchemas.params) {
      const result = targetSchemas.params.safeParse(req.params);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues));
      } else {
        req.params = result.data;
      }
    }

    if (targetSchemas.query) {
      const result = targetSchemas.query.safeParse(req.query);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues));
      } else {
        req.query = result.data;
      }
    }

    if (targetSchemas.body) {
      const result = targetSchemas.body.safeParse(req.body);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues));
      } else {
        req.body = result.data;
      }
    }

    if (details.length > 0) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Dados inválidos', details));
    }

    return next();
  };
}

module.exports = { validate };
