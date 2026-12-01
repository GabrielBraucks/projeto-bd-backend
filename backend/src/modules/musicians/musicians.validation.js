const { z } = require('zod');
const { positiveIntParam } = require('../../utils/commonSchemas');

const listMusiciansQuerySchema = z.object({
  nome: z.string().trim().optional(),
  instrumentoId: positiveIntParam.optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sort: z.string().trim().optional(),
});

const createMusicianSchema = z.object({
  nome: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  descricao: z.string().trim().max(255).nullable().optional(),
  fotoUrl: z.string().trim().url('URL da foto inválida').max(255).nullable().optional(),
  usuarioId: positiveIntParam.nullable().optional(),
  instrumentosIds: z.array(positiveIntParam).optional().default([]),
});

const updateMusicianSchema = z.object({
  nome: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  descricao: z.string().trim().max(255).nullable().optional(),
  fotoUrl: z.string().trim().url('URL da foto inválida').max(255).nullable().optional(),
  usuarioId: positiveIntParam.nullable().optional(),
  instrumentosIds: z.array(positiveIntParam).optional(),
});

const addMusicianInstrumentSchema = z.object({
  instrumentoId: positiveIntParam,
});

const musicianInstrumentParamsSchema = z.object({
  id: positiveIntParam,
  instrumentId: positiveIntParam,
});

module.exports = {
  listMusiciansQuerySchema,
  createMusicianSchema,
  updateMusicianSchema,
  addMusicianInstrumentSchema,
  musicianInstrumentParamsSchema,
};
