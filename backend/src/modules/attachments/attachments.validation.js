const { z } = require('zod');
const { positiveIntParam } = require('../../utils/commonSchemas');

const songAttachmentParamsSchema = z.object({
  id: positiveIntParam,
  attachmentId: positiveIntParam,
});

const upsertAttachmentSchema = z.object({
  nome: z.string().trim().max(100).nullable().optional(),
  conteudo: z.string().trim().min(1, 'Conteúdo é obrigatório').max(4000),
});

module.exports = {
  songAttachmentParamsSchema,
  upsertAttachmentSchema,
};
