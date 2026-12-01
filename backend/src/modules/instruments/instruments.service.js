const { db } = require('../../config/database');
const { AppError } = require('../../utils/AppError');
const { parsePagination } = require('../../utils/pagination');

function formatInstrument(row) {
  return {
    id: row.id,
    nome: row.nome,
    status: row.status,
  };
}

async function listInstruments(query) {
  const { page, limit, offset } = parsePagination(query);

  const baseQuery = db('instrumento').modify((qb) => {
    if (query.nome) {
      qb.whereRaw('LOWER(nome) LIKE ?', [`%${query.nome.toLowerCase()}%`]);
    }
    if (query.status) {
      qb.where({ status: query.status });
    }
  });

  const countRow = await baseQuery.clone().count('* as total').first();
  const total = Number(countRow.total);

  const rows = await baseQuery
    .clone()
    .select('id', 'nome', 'status')
    .orderBy('nome', 'asc')
    .limit(limit)
    .offset(offset);

  return {
    items: rows.map(formatInstrument),
    meta: { page, limit, total },
  };
}

async function getInstrumentById(id) {
  const row = await db('instrumento').select('id', 'nome', 'status').where({ id }).first();
  if (!row) {
    throw AppError.notFound('Instrumento não encontrado');
  }
  return formatInstrument(row);
}

async function createInstrument({ nome }) {
  const existing = await db('instrumento')
    .whereRaw('LOWER(nome) = ?', [nome.toLowerCase()])
    .first();

  if (existing) {
    throw AppError.conflict('Já existe um instrumento com este nome', 'INSTRUMENT_ALREADY_EXISTS');
  }

  const [inserted] = await db('instrumento')
    .insert({ nome, status: 'ACTIVE' })
    .returning('id');

  const id = typeof inserted === 'object' ? inserted.id : inserted;
  return getInstrumentById(id);
}

async function updateInstrument(id, { nome, status }) {
  const instrument = await db('instrumento').where({ id }).first();
  if (!instrument) {
    throw AppError.notFound('Instrumento não encontrado');
  }

  const duplicate = await db('instrumento')
    .whereRaw('LOWER(nome) = ?', [nome.toLowerCase()])
    .whereNot({ id })
    .first();

  if (duplicate) {
    throw AppError.conflict('Já existe um instrumento com este nome', 'INSTRUMENT_ALREADY_EXISTS');
  }

  const updateData = { nome };
  if (status !== undefined) {
    updateData.status = status;
  }

  await db('instrumento').where({ id }).update(updateData);
  return getInstrumentById(id);
}

async function updateInstrumentStatus(id, status) {
  const instrument = await db('instrumento').where({ id }).first();
  if (!instrument) {
    throw AppError.notFound('Instrumento não encontrado');
  }

  await db('instrumento').where({ id }).update({ status });
  return getInstrumentById(id);
}

async function deleteInstrument(id) {
  const instrument = await db('instrumento').where({ id }).first();
  if (!instrument) {
    throw AppError.notFound('Instrumento não encontrado');
  }

  const musicianLink = await db('musico_instrumento').where({ instrumento_id: id }).first();
  if (musicianLink) {
    throw AppError.conflict(
      'Instrumento não pode ser excluído pois está vinculado a um ou mais músicos',
      'INSTRUMENT_IN_USE'
    );
  }

  const repertoireLink = await db('repertorio_musico').where({ instrumento_id: id }).first();
  if (repertoireLink) {
    throw AppError.conflict(
      'Instrumento não pode ser excluído pois está vinculado a um ou mais repertórios',
      'INSTRUMENT_IN_USE'
    );
  }

  await db('instrumento').where({ id }).del();
}

module.exports = {
  listInstruments,
  getInstrumentById,
  createInstrument,
  updateInstrument,
  updateInstrumentStatus,
  deleteInstrument,
};
