const bcrypt = require('bcrypt');
const { db } = require('../../config/database');
const { env } = require('../../config/env');
const { AppError } = require('../../utils/AppError');
const { nowIso } = require('../../utils/date');
const { parsePagination } = require('../../utils/pagination');
const { formatUserResponse } = require('../auth/auth.service');

const PUBLIC_COLUMNS = [
  'id',
  'nome',
  'email',
  'role',
  'ativo',
  'criado_em',
  'atualizado_em',
];

async function countOtherActiveAdmins(excludeUserId) {
  const row = await db('usuario')
    .where({ role: 'ADMIN', ativo: true })
    .whereNot({ id: excludeUserId })
    .count('* as total')
    .first();
  return Number(row.total);
}

async function listUsers(query) {
  const { page, limit, offset } = parsePagination(query);

  const baseQuery = db('usuario').modify((qb) => {
    if (query.nome) {
      qb.whereRaw('LOWER(nome) LIKE ?', [`%${query.nome.toLowerCase()}%`]);
    }
    if (query.email) {
      qb.whereRaw('LOWER(email) LIKE ?', [`%${query.email.toLowerCase()}%`]);
    }
    if (query.role) {
      qb.where({ role: query.role });
    }
    if (query.status) {
      qb.where({ ativo: query.status === 'ACTIVE' });
    }
  });

  const countRow = await baseQuery.clone().count('* as total').first();
  const total = Number(countRow.total);

  const rows = await baseQuery
    .clone()
    .select(PUBLIC_COLUMNS)
    .orderBy('id', 'asc')
    .limit(limit)
    .offset(offset);

  return {
    items: rows.map(formatUserResponse),
    meta: { page, limit, total },
  };
}

async function getUserById(id) {
  const user = await db('usuario').select(PUBLIC_COLUMNS).where({ id }).first();
  if (!user) {
    throw AppError.notFound('Usuário não encontrado');
  }
  return formatUserResponse(user);
}

async function createUser({ nome, email, senha, role }) {
  const existing = await db('usuario').where({ email }).first();
  if (existing) {
    throw AppError.conflict('Já existe um usuário com este e-mail', 'EMAIL_ALREADY_EXISTS');
  }

  const senhaHash = await bcrypt.hash(senha, env.bcryptRounds);
  const now = nowIso();

  const [inserted] = await db('usuario')
    .insert({
      nome,
      email,
      senha_hash: senhaHash,
      role,
      ativo: true,
      token_version: 0,
      criado_em: now,
      atualizado_em: now,
    })
    .returning('id');

  const userId = typeof inserted === 'object' ? inserted.id : inserted;
  return getUserById(userId);
}

async function updateUser(id, data) {
  const user = await db('usuario').where({ id }).first();
  if (!user) {
    throw AppError.notFound('Usuário não encontrado');
  }

  if (data.email && data.email !== user.email) {
    const emailOwner = await db('usuario')
      .where({ email: data.email })
      .whereNot({ id })
      .first();
    if (emailOwner) {
      throw AppError.conflict('Já existe um usuário com este e-mail', 'EMAIL_ALREADY_EXISTS');
    }
  }

  const updatePayload = {
    atualizado_em: nowIso(),
  };
  if (data.nome !== undefined) updatePayload.nome = data.nome;
  if (data.email !== undefined) updatePayload.email = data.email;

  await db('usuario').where({ id }).update(updatePayload);
  return getUserById(id);
}

async function updateUserRole(id, role) {
  const user = await db('usuario').where({ id }).first();
  if (!user) {
    throw AppError.notFound('Usuário não encontrado');
  }

  if (user.role === 'ADMIN' && role !== 'ADMIN' && user.ativo) {
    const otherAdmins = await countOtherActiveAdmins(id);
    if (otherAdmins === 0) {
      throw AppError.conflict(
        'Não é possível remover o perfil do último administrador ativo',
        'LAST_ADMIN_PROTECTED'
      );
    }
  }

  await db('usuario').where({ id }).update({
    role,
    atualizado_em: nowIso(),
  });

  return getUserById(id);
}

async function updateUserStatus(id, status, requesterId) {
  const user = await db('usuario').where({ id }).first();
  if (!user) {
    throw AppError.notFound('Usuário não encontrado');
  }

  const ativo = status === 'ACTIVE';

  if (!ativo && Number(id) === Number(requesterId)) {
    throw AppError.conflict(
      'Não é possível desativar a própria conta',
      'SELF_DEACTIVATION_FORBIDDEN'
    );
  }

  if (!ativo && user.role === 'ADMIN' && user.ativo) {
    const otherAdmins = await countOtherActiveAdmins(id);
    if (otherAdmins === 0) {
      throw AppError.conflict(
        'Não é possível desativar o último administrador ativo',
        'LAST_ADMIN_PROTECTED'
      );
    }
  }

  const updateData = {
    ativo,
    atualizado_em: nowIso(),
  };
  if (!ativo) {
    updateData.token_version = Number(user.token_version) + 1;
  }

  await db('usuario').where({ id }).update(updateData);
  return getUserById(id);
}

async function deleteUser(id, requesterId) {
  const user = await db('usuario').where({ id }).first();
  if (!user) {
    throw AppError.notFound('Usuário não encontrado');
  }

  if (Number(id) === Number(requesterId)) {
    throw AppError.conflict(
      'Não é possível excluir a própria conta',
      'SELF_DELETION_FORBIDDEN'
    );
  }

  if (user.role === 'ADMIN' && user.ativo) {
    const otherAdmins = await countOtherActiveAdmins(id);
    if (otherAdmins === 0) {
      throw AppError.conflict(
        'Não é possível excluir o último administrador ativo',
        'LAST_ADMIN_PROTECTED'
      );
    }
  }

  await db('usuario').where({ id }).del();
}

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserRole,
  updateUserStatus,
  deleteUser,
};
