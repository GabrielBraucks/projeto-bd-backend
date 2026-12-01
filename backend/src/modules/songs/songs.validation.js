const { z } = require('zod');

const listSongsQuerySchema = z.object({
  titulo: z.string().trim().optional(),
  grupoAutor: z.string().trim().optional(),
  tom: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sort: z.string().trim().optional(),
});

const createSongSchema = z.object({
  titulo: z.string().trim().min(1, 'Título é obrigatório').max(150),
  grupoAutor: z.string().trim().max(150).nullable().optional(),
  tom: z.string().trim().max(10).nullable().optional(),
  descricao: z.string().trim().max(255).nullable().optional(),
});

const updateSongSchema = z.object({
  titulo: z.string().trim().min(1, 'Título é obrigatório').max(150),
  grupoAutor: z.string().trim().max(150).nullable().optional(),
  tom: z.string().trim().max(10).nullable().optional(),
  descricao: z.string().trim().max(255).nullable().optional(),
});

module.exports = {
  listSongsQuerySchema,
  createSongSchema,
  updateSongSchema,
};
