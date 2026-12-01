const { db } = require('../../config/database');
const { AppError } = require('../../utils/AppError');

function formatAttachment(row) {
  return {
    id: row.id,
    nome: row.nome ?? null,
    conteudo: row.conteudo,
    musicaId: row.musica_id,
  };
}

async function ensureSongExists(songId) {
  const song = await db('musica').where({ id: songId }).first();
  if (!song) {
    throw AppError.notFound('Música não encontrada');
  }
  return song;
}

async function listAttachmentsBySong(songId) {
  await ensureSongExists(songId);
  const rows = await db('anexo').where({ musica_id: songId }).orderBy('id', 'asc');
  return rows.map(formatAttachment);
}

async function getAttachmentById(songId, attachmentId) {
  await ensureSongExists(songId);
  const row = await db('anexo').where({ id: attachmentId, musica_id: songId }).first();
  if (!row) {
    throw AppError.notFound('Anexo não encontrado para esta música');
  }
  return formatAttachment(row);
}

async function createAttachment(songId, { nome, conteudo }) {
  await ensureSongExists(songId);

  const [inserted] = await db('anexo')
    .insert({
      nome: nome ?? null,
      conteudo,
      musica_id: songId,
    })
    .returning('id');

  const id = typeof inserted === 'object' ? inserted.id : inserted;
  return getAttachmentById(songId, id);
}

async function updateAttachment(songId, attachmentId, { nome, conteudo }) {
  await ensureSongExists(songId);

  const existing = await db('anexo').where({ id: attachmentId, musica_id: songId }).first();
  if (!existing) {
    throw AppError.notFound('Anexo não encontrado para esta música');
  }

  const updateData = { conteudo };
  if (nome !== undefined) {
    updateData.nome = nome;
  }

  await db('anexo').where({ id: attachmentId, musica_id: songId }).update(updateData);
  return getAttachmentById(songId, attachmentId);
}

async function deleteAttachment(songId, attachmentId) {
  await ensureSongExists(songId);

  const existing = await db('anexo').where({ id: attachmentId, musica_id: songId }).first();
  if (!existing) {
    throw AppError.notFound('Anexo não encontrado para esta música');
  }

  await db('anexo').where({ id: attachmentId, musica_id: songId }).del();
}

module.exports = {
  listAttachmentsBySong,
  getAttachmentById,
  createAttachment,
  updateAttachment,
  deleteAttachment,
};
