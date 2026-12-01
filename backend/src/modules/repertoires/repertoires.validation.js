const { z } = require('zod');
const { positiveIntParam } = require('../../utils/commonSchemas');

const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}(T.*)?$/, 'Data deve estar no formato YYYY-MM-DD')
  .max(30);

const listRepertoiresQuerySchema = z.object({
  dataInicio: dateStringSchema.optional(),
  dataFim: dateStringSchema.optional(),
  descricao: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sort: z.string().trim().optional(),
});

const createRepertoireSchema = z.object({
  data: dateStringSchema,
  descricao: z.string().trim().max(255).nullable().optional(),
});

const updateRepertoireSchema = z.object({
  data: dateStringSchema,
  descricao: z.string().trim().max(255).nullable().optional(),
});

const repertoireSongParamsSchema = z.object({
  id: positiveIntParam,
  songId: positiveIntParam,
});

const addRepertoireSongSchema = z.object({
  musicaId: positiveIntParam,
  ordem: z.coerce.number().int().positive('Ordem deve ser um inteiro positivo').nullable().optional(),
  tomExecucao: z.string().trim().max(10).nullable().optional(),
});

const updateRepertoireSongSchema = z
  .object({
    ordem: z.coerce.number().int().positive('Ordem deve ser um inteiro positivo').nullable().optional(),
    tomExecucao: z.string().trim().max(10).nullable().optional(),
  })
  .refine((data) => data.ordem !== undefined || data.tomExecucao !== undefined, {
    message: 'Informe ao menos ordem ou tomExecucao para atualizar',
  });

const reorderRepertoireSongsSchema = z.object({
  musicas: z
    .array(
      z.object({
        musicaId: positiveIntParam,
        ordem: z.coerce.number().int().positive('Ordem deve ser um inteiro positivo'),
      })
    )
    .min(1, 'Informe ao menos uma música para ordenação'),
});

const repertoireMusicianParamsSchema = z.object({
  id: positiveIntParam,
  musicianId: positiveIntParam,
});

const addRepertoireMusicianSchema = z.object({
  musicoId: positiveIntParam,
  instrumentoId: positiveIntParam.nullable().optional(),
});

const updateRepertoireMusicianSchema = z.object({
  instrumentoId: positiveIntParam.nullable(),
});

module.exports = {
  listRepertoiresQuerySchema,
  createRepertoireSchema,
  updateRepertoireSchema,
  repertoireSongParamsSchema,
  addRepertoireSongSchema,
  updateRepertoireSongSchema,
  reorderRepertoireSongsSchema,
  repertoireMusicianParamsSchema,
  addRepertoireMusicianSchema,
  updateRepertoireMusicianSchema,
};
