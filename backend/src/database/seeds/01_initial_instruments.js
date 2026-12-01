/**
 * Seed inicial opcional apenas com instrumentos básicos.
 * Usuários não são criados no seed para preservar o fluxo de /auth/initial-setup.
 *
 * @param {import('knex').Knex} knex
 */
exports.seed = async function seed(knex) {
  const existing = await knex('instrumento').count('* as total').first();
  if (Number(existing.total) > 0) {
    return;
  }

  await knex('instrumento').insert([
    { nome: 'Voz', status: 'ACTIVE' },
    { nome: 'Violão', status: 'ACTIVE' },
    { nome: 'Guitarra', status: 'ACTIVE' },
    { nome: 'Contrabaixo', status: 'ACTIVE' },
    { nome: 'Teclado', status: 'ACTIVE' },
    { nome: 'Bateria', status: 'ACTIVE' },
  ]);
};
