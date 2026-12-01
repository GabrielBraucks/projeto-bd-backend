const { z } = require('zod');
const { positiveIntParam } = require('../../utils/commonSchemas');

const songLinkParamsSchema = z.object({
  id: positiveIntParam,
  linkId: positiveIntParam,
});

const upsertLinkSchema = z.object({
  url: z.string().trim().url('URL inválida').max(500),
  descricao: z.string().trim().max(255).nullable().optional(),
});

module.exports = {
  songLinkParamsSchema,
  upsertLinkSchema,
};
