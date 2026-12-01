const { z } = require('zod');

const initialSetupSchema = z.object({
  nome: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  email: z.string().trim().toLowerCase().email('E-mail inválido').max(255),
  senha: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres').max(100),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  senha: z.string().min(1, 'Senha é obrigatória'),
});

const changePasswordSchema = z.object({
  senhaAtual: z.string().min(1, 'Senha atual é obrigatória'),
  senhaNova: z.string().min(6, 'Nova senha deve ter pelo menos 6 caracteres').max(100),
});

module.exports = {
  initialSetupSchema,
  loginSchema,
  changePasswordSchema,
};
