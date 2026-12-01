const { db } = require('../../config/database');
const { AppError } = require('../../utils/AppError');
const { nowIso } = require('../../utils/date');
const { parsePagination, parseSort } = require('../../utils/pagination');

const SORT_COLUMNS = {
  id: 'id',
  titulo: 'titulo',
  grupoAutor: 'grupo_autor',
  tom: 'tom',
  status: 'status',
  criadoEm: 'criado_em',
  atualizadoEm: 'atualizado_em',
};

function formatSongSummary(row) {
  return {
    id: row.id,
    titulo: row.titulo,
    grupoAutor: row.grupo_autor ?? null,
    tom: row.tom ?? null,
    descricao: row.descricao ?? null,
    status: row.status,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

async function listSongs(query) {
  const { page, limit, offset } = parsePagination(query, 20);
  const { column, direction } = parseSort(query.sort, SORT_COLUMNS, 'titulo', 'asc');

  const baseQuery = db('musica').modify((qb) => {
    if (query.titulo) {
      qb.whereRaw('LOWER(titulo) LIKE ?', [`%${query.titulo.toLowerCase()}%`]);
    }
    if (query.grupoAutor) {
      qb.whereRaw('LOWER(grupo_autor) LIKE ?', [`%${query.grupoAutor.toLowerCase()}%`]);
    }
    if (query.tom) {
      qb.whereRaw('LOWER(tom) = ?', [query.tom.toLowerCase()]);
    }
    if (query.status) {
      qb.where({ status: query.status });
    }
  });

  const countRow = await baseQuery.clone().count('* as total').first();
  const total = Number(countRow.total);

  const rows = await baseQuery
    .clone()
    .select('*')
    .orderBy(column, direction)
    .limit(limit)
    .offset(offset);

  return {
    items: rows.map(formatSongSummary),
    meta: { page, limit, total },
  };
}

async function getSongById(id) {
  const song = await db('musica').where({ id }).first();
  if (!song) {
    throw AppError.notFound('Música não encontrada');
  }

  const [links, anexos] = await Promise.all([
    db('link').select('id', 'url', 'descricao', 'musica_id as musicaId').where({ musica_id: id }).orderBy('id', 'asc'),
    db('anexo').select('id', 'nome', 'conteudo', 'musica_id as musicaId').where({ musica_id: id }).orderBy('id', 'asc'),
  ]);

  return {
    ...formatSongSummary(song),
    links,
    anexos,
  };
}

async function createSong(data) {
  const now = nowIso();
  const [inserted] = await db('musica')
    .insert({
      titulo: data.titulo,
      grupo_autor: data.grupoAutor ?? null,
      tom: data.tom ?? null,
      descricao: data.descricao ?? null,
      status: 'ACTIVE',
      criado_em: now,
      atualizado_em: now,
    })
    .returning('id');

  const id = typeof inserted === 'object' ? inserted.id : inserted;
  return getSongById(id);
}

async function updateSong(id, data) {
  const song = await db('musica').where({ id }).first();
  if (!song) {
    throw AppError.notFound('Música não encontrada');
  }

  const updatePayload = {
    titulo: data.titulo,
    atualizado_em: nowIso(),
  };
  if (data.grupoAutor !== undefined) updatePayload.grupo_autor = data.grupoAutor;
  if (data.tom !== undefined) updatePayload.tom = data.tom;
  if (data.descricao !== undefined) updatePayload.descricao = data.descricao;

  await db('musica').where({ id }).update(updatePayload);
  return getSongById(id);
}

async function updateSongStatus(id, status) {
  const song = await db('musica').where({ id }).first();
  if (!song) {
    throw AppError.notFound('Música não encontrada');
  }

  await db('musica').where({ id }).update({
    status,
    atualizado_em: nowIso(),
  });

  return getSongById(id);
}

async function deleteSong(id) {
  const song = await db('musica').where({ id }).first();
  if (!song) {
    throw AppError.notFound('Música não encontrada');
  }

  const repertoireLink = await db('repertorio_musica').where({ musica_id: id }).first();
  if (repertoireLink) {
    throw AppError.conflict(
      'Música possui vínculo com repertórios e não pode ser excluída; utilize o arquivamento via status',
      'SONG_IN_REPERTOIRE'
    );
  }

  await db('musica').where({ id }).del();
}

module.exports = {
  listSongs,
  getSongById,
  createSong,
  updateSong,
  updateSongStatus,
  deleteSong,
};
