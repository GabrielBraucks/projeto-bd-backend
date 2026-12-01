const { z } = require('zod');

const positiveIntParam = z.coerce
  .number({ invalid_type_error: 'ID deve ser um número' })
  .int('ID deve ser um número inteiro')
  .positive('ID deve ser maior que zero');

const idParamsSchema = z.object({
  id: positiveIntParam,
});

const statusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE'], {
    errorMap: () => ({ message: 'Status deve ser ACTIVE ou INACTIVE' }),
  }),
});

module.exports = { positiveIntParam, idParamsSchema, statusSchema };
