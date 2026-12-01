const { z } = require('zod');

const listInstrumentsQuerySchema = z.object({
  nome: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

const createInstrumentSchema = z.object({
  nome: z.string().trim().min(1, 'Nome é obrigatório').max(100),
});

const updateInstrumentSchema = z.object({
  nome: z.string().trim().min(1, 'Nome é obrigatório').max(100),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

module.exports = {
  listInstrumentsQuerySchema,
  createInstrumentSchema,
  updateInstrumentSchema,
};
