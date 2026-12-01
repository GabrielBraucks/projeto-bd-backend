process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';
process.env.BCRYPT_ROUNDS = '4';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('../src/app');
const { db } = require('../src/config/database');

let server;
let baseUrl;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  return { status: res.status, data };
}

describe('API Projeto de Banco de Dados', () => {
  let adminToken;
  let userToken;
  let regularUserId;
  let violaoId;
  let vozId;
  let tecladoId;
  let musicoId;
  let song1Id;
  let song2Id;
  let linkId;
  let attachmentId;
  let repertoireId;

  before(async () => {
    await db.migrate.latest();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await db.destroy();
  });

  it('GET /health retorna status ok', async () => {
    const res = await request('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.data.status, 'ok');
  });

  it('Fluxo de inicialização (/auth/setup-status e /auth/initial-setup)', async () => {
    const statusBefore = await request('/api/v1/auth/setup-status');
    assert.equal(statusBefore.status, 200);
    assert.deepEqual(statusBefore.data, { initialized: false });

    const setupRes = await request('/api/v1/auth/initial-setup', {
      method: 'POST',
      body: {
        nome: 'Administrador',
        email: 'admin@email.com',
        senha: 'senha-forte-123',
      },
    });
    assert.equal(setupRes.status, 201);
    assert.equal(setupRes.data.data.usuario.role, 'ADMIN');
    assert.ok(setupRes.data.data.token);

    const statusAfter = await request('/api/v1/auth/setup-status');
    assert.equal(statusAfter.status, 200);
    assert.deepEqual(statusAfter.data, { initialized: true });

    const secondSetup = await request('/api/v1/auth/initial-setup', {
      method: 'POST',
      body: {
        nome: 'Outro Admin',
        email: 'outro@email.com',
        senha: 'senha-forte-123',
      },
    });
    assert.equal(secondSetup.status, 409);
  });

  it('Login, /auth/me, troca de senha e logout invalidam tokens anteriores', async () => {
    const loginRes = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'admin@email.com', senha: 'senha-forte-123' },
    });
    assert.equal(loginRes.status, 200);
    adminToken = loginRes.data.data.token;

    const meRes = await request('/api/v1/auth/me', { token: adminToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.data.email, 'admin@email.com');

    const changeRes = await request('/api/v1/auth/change-password', {
      method: 'PATCH',
      token: adminToken,
      body: { senhaAtual: 'senha-forte-123', senhaNova: 'nova-senha-456' },
    });
    assert.equal(changeRes.status, 200);

    // Token antigo deve ser invalidado após troca de senha
    const oldTokenMe = await request('/api/v1/auth/me', { token: adminToken });
    assert.equal(oldTokenMe.status, 401);

    const relogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'admin@email.com', senha: 'nova-senha-456' },
    });
    assert.equal(relogin.status, 200);
    adminToken = relogin.data.data.token;

    // Cria token temporário via login e testa logout
    const tempLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'admin@email.com', senha: 'nova-senha-456' },
    });
    const tempToken = tempLogin.data.data.token;

    const logoutRes = await request('/api/v1/auth/logout', {
      method: 'POST',
      token: tempToken,
    });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await request('/api/v1/auth/me', { token: tempToken });
    assert.equal(afterLogout.status, 401);

    // Reautentica admin para os próximos testes
    const finalLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'admin@email.com', senha: 'nova-senha-456' },
    });
    adminToken = finalLogin.data.data.token;
  });

  it('Gerenciamento de usuários e controle de permissões', async () => {
    const createUser = await request('/api/v1/users', {
      method: 'POST',
      token: adminToken,
      body: {
        nome: 'João Membro',
        email: 'joao@email.com',
        senha: 'user-senha-123',
        role: 'USER',
      },
    });
    assert.equal(createUser.status, 201);
    regularUserId = createUser.data.data.id;

    // Impede desativar último admin
    const me = await request('/api/v1/auth/me', { token: adminToken });
    const selfDeactivate = await request(`/api/v1/users/${me.data.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'INACTIVE' },
    });
    assert.equal(selfDeactivate.status, 409);

    const demoteLastAdmin = await request(`/api/v1/users/${me.data.data.id}/role`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'USER' },
    });
    assert.equal(demoteLastAdmin.status, 409);

    const userLogin = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'joao@email.com', senha: 'user-senha-123' },
    });
    assert.equal(userLogin.status, 200);
    userToken = userLogin.data.data.token;

    // USER não pode listar usuários
    const forbiddenUsers = await request('/api/v1/users', { token: userToken });
    assert.equal(forbiddenUsers.status, 403);

    // ADMIN pode listar usuários com filtro
    const listUsers = await request('/api/v1/users?role=USER&status=ACTIVE', {
      token: adminToken,
    });
    assert.equal(listUsers.status, 200);
    assert.equal(listUsers.data.meta.total, 1);
    assert.equal(listUsers.data.data[0].id, regularUserId);
  });

  it('CRUD de instrumentos e músicos com associações', async () => {
    const i1 = await request('/api/v1/instruments', {
      method: 'POST',
      token: adminToken,
      body: { nome: 'Violão' },
    });
    assert.equal(i1.status, 201);
    violaoId = i1.data.data.id;

    const i2 = await request('/api/v1/instruments', {
      method: 'POST',
      token: adminToken,
      body: { nome: 'Voz' },
    });
    vozId = i2.data.data.id;

    const i3 = await request('/api/v1/instruments', {
      method: 'POST',
      token: adminToken,
      body: { nome: 'Teclado' },
    });
    tecladoId = i3.data.data.id;

    // Duplicidade de instrumento
    const dupInstrument = await request('/api/v1/instruments', {
      method: 'POST',
      token: adminToken,
      body: { nome: 'violão' },
    });
    assert.equal(dupInstrument.status, 409);

    // USER não pode criar instrumento
    const userCreateInstrument = await request('/api/v1/instruments', {
      method: 'POST',
      token: userToken,
      body: { nome: 'Baixo' },
    });
    assert.equal(userCreateInstrument.status, 403);

    // Criar músico
    const mRes = await request('/api/v1/musicians', {
      method: 'POST',
      token: adminToken,
      body: {
        nome: 'João Silva',
        descricao: 'Músico e vocalista',
        instrumentosIds: [violaoId, vozId],
      },
    });
    assert.equal(mRes.status, 201);
    musicoId = mRes.data.data.id;
    assert.equal(mRes.data.data.instrumentos.length, 2);

    // USER pode consultar músicos
    const listMusicians = await request(`/api/v1/musicians?instrumentoId=${violaoId}`, {
      token: userToken,
    });
    assert.equal(listMusicians.status, 200);
    assert.equal(listMusicians.data.data.length, 1);

    // Adicionar e remover instrumento individual
    const addInst = await request(`/api/v1/musicians/${musicoId}/instruments`, {
      method: 'POST',
      token: adminToken,
      body: { instrumentoId: tecladoId },
    });
    assert.equal(addInst.status, 201);
    assert.equal(addInst.data.data.length, 3);

    const delInst = await request(`/api/v1/musicians/${musicoId}/instruments/${tecladoId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delInst.status, 204);
  });

  it('CRUD de músicas, links e anexos', async () => {
    const s1 = await request('/api/v1/songs', {
      method: 'POST',
      token: adminToken,
      body: {
        titulo: 'Música Exemplo 1',
        grupoAutor: 'Grupo A',
        tom: 'G',
        descricao: 'Introdução suave',
      },
    });
    assert.equal(s1.status, 201);
    song1Id = s1.data.data.id;

    const s2 = await request('/api/v1/songs', {
      method: 'POST',
      token: adminToken,
      body: {
        titulo: 'Música Exemplo 2',
        grupoAutor: 'Grupo B',
        tom: 'C',
      },
    });
    assert.equal(s2.status, 201);
    song2Id = s2.data.data.id;

    const linkRes = await request(`/api/v1/songs/${song1Id}/links`, {
      method: 'POST',
      token: adminToken,
      body: { url: 'https://example.com/cifra', descricao: 'Cifra' },
    });
    assert.equal(linkRes.status, 201);
    linkId = linkRes.data.data.id;

    const attRes = await request(`/api/v1/songs/${song1Id}/attachments`, {
      method: 'POST',
      token: adminToken,
      body: { nome: 'Letra e Cifra', conteudo: '[G] Exemplo de [D] cifra' },
    });
    assert.equal(attRes.status, 201);
    attachmentId = attRes.data.data.id;

    // USER lê detalhes da música com links e anexos
    const songDetails = await request(`/api/v1/songs/${song1Id}`, { token: userToken });
    assert.equal(songDetails.status, 200);
    assert.equal(songDetails.data.data.links.length, 1);
    assert.equal(songDetails.data.data.anexos.length, 1);

    // Atualiza e consulta anexo específico
    const attGet = await request(`/api/v1/songs/${song1Id}/attachments/${attachmentId}`, {
      token: userToken,
    });
    assert.equal(attGet.status, 200);
    assert.equal(attGet.data.data.nome, 'Letra e Cifra');

    const linkUpdate = await request(`/api/v1/songs/${song1Id}/links/${linkId}`, {
      method: 'PUT',
      token: adminToken,
      body: { url: 'https://example.com/cifra-v2', descricao: 'Cifra Atualizada' },
    });
    assert.equal(linkUpdate.status, 200);
    assert.equal(linkUpdate.data.data.descricao, 'Cifra Atualizada');
  });

  it('Repertórios, ordenação de músicas e escala de músicos', async () => {
    const repRes = await request('/api/v1/repertoires', {
      method: 'POST',
      token: adminToken,
      body: { data: '2026-12-20', descricao: 'Apresentação de Natal' },
    });
    assert.equal(repRes.status, 201);
    repertoireId = repRes.data.data.id;

    // Adiciona músicas ao repertório
    const addSong1 = await request(`/api/v1/repertoires/${repertoireId}/songs`, {
      method: 'POST',
      token: adminToken,
      body: { musicaId: song1Id, ordem: 1, tomExecucao: 'A' },
    });
    assert.equal(addSong1.status, 201);

    const addSong2 = await request(`/api/v1/repertoires/${repertoireId}/songs`, {
      method: 'POST',
      token: adminToken,
      body: { musicaId: song2Id, ordem: 2, tomExecucao: 'D' },
    });
    assert.equal(addSong2.status, 201);

    // Impede música duplicada no repertório
    const dupSong = await request(`/api/v1/repertoires/${repertoireId}/songs`, {
      method: 'POST',
      token: adminToken,
      body: { musicaId: song1Id, ordem: 3 },
    });
    assert.equal(dupSong.status, 409);

    // Reordena em transação
    const reorderRes = await request(`/api/v1/repertoires/${repertoireId}/songs/order`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        musicas: [
          { musicaId: song2Id, ordem: 1 },
          { musicaId: song1Id, ordem: 2 },
        ],
      },
    });
    assert.equal(reorderRes.status, 200);
    assert.equal(reorderRes.data.data[0].musicaId, song2Id);
    assert.equal(reorderRes.data.data[1].musicaId, song1Id);

    // Escala músico com instrumento não associado deve falhar (409)
    const invalidInstrument = await request(`/api/v1/repertoires/${repertoireId}/musicians`, {
      method: 'POST',
      token: adminToken,
      body: { musicoId: musicoId, instrumentoId: tecladoId },
    });
    assert.equal(invalidInstrument.status, 409);

    // Escala músico com instrumento válido
    const validSchedule = await request(`/api/v1/repertoires/${repertoireId}/musicians`, {
      method: 'POST',
      token: adminToken,
      body: { musicoId: musicoId, instrumentoId: violaoId },
    });
    assert.equal(validSchedule.status, 201);
    assert.equal(validSchedule.data.data.instrumentoNome, 'Violão');

    // Atualiza instrumento na escala
    const updateSchedule = await request(
      `/api/v1/repertoires/${repertoireId}/musicians/${musicoId}`,
      {
        method: 'PUT',
        token: adminToken,
        body: { instrumentoId: vozId },
      }
    );
    assert.equal(updateSchedule.status, 200);
    assert.equal(updateSchedule.data.data.instrumentoNome, 'Voz');

    // Consulta completa do repertório
    const repDetail = await request(`/api/v1/repertoires/${repertoireId}`, {
      token: userToken,
    });
    assert.equal(repDetail.status, 200);
    assert.equal(repDetail.data.data.musicas.length, 2);
    assert.equal(repDetail.data.data.musicos.length, 1);

    // Filtro por período
    const filterRep = await request(
      '/api/v1/repertoires?dataInicio=2026-12-01&dataFim=2026-12-31',
      { token: userToken }
    );
    assert.equal(filterRep.status, 200);
    assert.equal(filterRep.data.meta.total, 1);

    // Proteção de histórico ao tentar excluir músico escalado
    const delMusician = await request(`/api/v1/musicians/${musicoId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delMusician.status, 409);
  });
});
