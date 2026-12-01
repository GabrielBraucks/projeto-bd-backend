const { z } = require('zod');

const listUsersQuerySchema = z.object({
  nome: z.string().trim().optional(),
  email: z.string().trim().optional(),
  role: z.enum(['ADMIN', 'USER']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

const createUserSchema = z.object({
  nome: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  email: z.string().trim().toLowerCase().email('E-mail inválido').max(255),
  senha: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres').max(100),
  role: z.enum(['ADMIN', 'USER']).default('USER'),
});

const updateUserSchema = z
  .object({
    nome: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100).optional(),
    email: z.string().trim().toLowerCase().email('E-mail inválido').max(255).optional(),
  })
  .strict()
  .refine((data) => data.nome !== undefined || data.email !== undefined, {
    message: 'Informe ao menos um campo para atualização (nome ou email)',
  });

const updateUserRoleSchema = z.object({
  role: z.enum(['ADMIN', 'USER'], {
    errorMap: () => ({ message: 'Role deve ser ADMIN ou USER' }),
  }),
});

const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE'], {
    errorMap: () => ({ message: 'Status deve ser ACTIVE ou INACTIVE' }),
  }),
});

module.exports = {
  listUsersQuerySchema,
  createUserSchema,
  updateUserSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
};
