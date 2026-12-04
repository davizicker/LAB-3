import { AuthService } from '../services/AuthService.js';
import { Curso } from '../models/Curso.js';
import { PeriodoMatricula } from '../models/PeriodoMatricula.js';
import { Curriculo } from '../models/Curriculo.js';
import { Disciplina } from '../models/Disciplina.js';
import {
  esc, moeda, dataHora, paraInputData, badge, barraVagas, toast, erro, confirmar, comCarregamento,
  linhaVazia, montarNavbar, opcoes, baixarCsv,
} from '../ui.js';

const $ = (id) => document.getElementById(id);
const estado = {
  secretaria: null,
  cursos: [],
  periodos: [],
  curriculos: [],
  disciplinas: [],
  usuarios: [],
  cobrancas: [],
};
const modais = {};

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------
async function iniciar() {
  const secretaria = await AuthService.protegerPagina('SECRETARIA');
  if (!secretaria) return;
  estado.secretaria = secretaria;
  montarNavbar(secretaria, () => AuthService.logout());

  for (const nome of ['periodo', 'curso', 'disciplina', 'usuario', 'alunos']) {
    modais[nome] = new bootstrap.Modal($(`modal-${nome}`));
  }
  registrarEventos();
  await recarregar();
}

async function recarregar() {
  try {
    [estado.cursos, estado.periodos, estado.curriculos, estado.disciplinas, estado.usuarios, estado.cobrancas] = await Promise.all([
      Curso.listar(),
      PeriodoMatricula.listar(),
      Curriculo.listar(),
      Disciplina.listar(),
      estado.secretaria.listarUsuarios(),
      estado.secretaria.listarCobrancas(),
    ]);
    renderTudo();
  } catch (e) {
    erro(e);
  }
}

function renderTudo() {
  renderPainel();
  renderPeriodos();
  renderCursos();
  renderCurriculos();
  renderDisciplinas();
  renderUsuarios();
  renderCobrancas();
}

const professores = () => estado.usuarios.filter((u) => u.tipo === 'PROFESSOR');

// ---------------------------------------------------------------------------
// Painel
// ---------------------------------------------------------------------------
function renderPainel() {
  const periodoAtual = estado.periodos.find((p) => p.estaAberto()) ?? estado.periodos[0];
  const discAtual = periodoAtual ? estado.disciplinas.filter((d) => d.periodoId === periodoAtual.id) : [];
  const indicadores = [
    ['bi-people-fill', 'primary', 'Alunos', estado.usuarios.filter((u) => u.tipo === 'ALUNO').length],
    ['bi-person-workspace', 'success', 'Professores', professores().length],
    ['bi-book-fill', 'info', `Disciplinas ${periodoAtual?.semestre ?? ''}`, discAtual.length],
    ['bi-calendar-check', periodoAtual?.estaAberto() ? 'success' : 'secondary', 'Período atual', periodoAtual ? `${periodoAtual.semestre} · ${periodoAtual.situacao}` : '—'],
  ];
  $('indicadores').innerHTML = indicadores.map(([icone, cor, rotulo, valor]) => `
    <div class="col-sm-6 col-lg-3"><div class="card card-indicador h-100"><div class="card-body d-flex align-items-center gap-3">
      <span class="icone bg-${cor}-subtle text-${cor}"><i class="bi ${icone}"></i></span>
      <div><div class="small text-body-secondary">${esc(rotulo)}</div><div class="h5 mb-0">${esc(valor)}</div></div>
    </div></div></div>`).join('');

  $('tb-painel').innerHTML = discAtual.length
    ? discAtual.map((d) => `<tr><td class="fw-semibold">${esc(d.codigo)}</td><td>${esc(d.nome)}</td><td><small>${esc(d.cursoNome)}</small></td>
        <td>${esc(d.professorNome ?? '—')}</td><td>${barraVagas(d.qtdMatriculados)}</td><td>${badge(d.status)}</td></tr>`).join('')
    : linhaVazia(6, 'Nenhuma disciplina no período atual.');
}

// ---------------------------------------------------------------------------
// Períodos
// ---------------------------------------------------------------------------
function renderPeriodos() {
  $('tb-periodos').innerHTML = estado.periodos.length
    ? estado.periodos.map((p) => `<tr>
        <td class="fw-semibold">${esc(p.semestre)}</td><td>${dataHora(p.dataInicio)}</td><td>${dataHora(p.dataFim)}</td>
        <td>${badge(p.situacao)}</td>
        <td class="text-end text-nowrap">
          ${p.encerrado ? '' : `<button class="btn btn-sm btn-warning" data-acao="encerrar-periodo" data-id="${p.id}"><i class="bi bi-flag-fill"></i> Encerrar</button>`}
          <button class="btn btn-sm btn-outline-primary" data-acao="editar-periodo" data-id="${p.id}" title="Editar"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-acao="excluir-periodo" data-id="${p.id}" title="Excluir"><i class="bi bi-trash"></i></button>
        </td></tr>`).join('')
    : linhaVazia(5);
}

function abrirPeriodo(p = null) {
  const f = $('form-periodo');
  f.reset();
  f.classList.remove('was-validated');
  f.chave.value = p?.id ?? '';
  f.semestre.value = p?.semestre ?? '';
  f.inicio.value = paraInputData(p?.dataInicio);
  f.fim.value = paraInputData(p?.dataFim);
  modais.periodo.show();
}

async function salvarPeriodo(ev) {
  ev.preventDefault();
  const f = ev.target;
  f.classList.add('was-validated');
  if (!f.checkValidity()) return;
  const periodo = new PeriodoMatricula({
    id: f.chave.value ? Number(f.chave.value) : null,
    semestre: f.semestre.value.trim(),
    data_inicio: f.inicio.value,
    data_fim: f.fim.value,
  });
  await executar(ev.submitter, () => periodo.salvar(), 'Período salvo.', modais.periodo);
}

async function encerrarPeriodo(p) {
  const ok = await confirmar(
    `Encerrar o período ${p.semestre}? Disciplinas com menos de 3 alunos serão canceladas e as demais ativadas. Esta ação não pode ser desfeita.`,
    { titulo: 'Encerrar período de matrículas', botao: 'Encerrar período', cor: 'warning' },
  );
  if (!ok) return;
  try {
    const r = await estado.secretaria.encerrarPeriodo(p);
    toast(`Período ${p.semestre} encerrado: ${r.ativas} disciplina(s) ativa(s), ${r.canceladas} cancelada(s).`);
    await recarregar();
  } catch (e) {
    erro(e);
  }
}

// ---------------------------------------------------------------------------
// Cursos
// ---------------------------------------------------------------------------
function renderCursos() {
  $('tb-cursos').innerHTML = estado.cursos.length
    ? estado.cursos.map((c) => `<tr><td class="fw-semibold">${esc(c.nome)}</td><td>${c.creditos}</td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-primary" data-acao="editar-curso" data-id="${c.id}" title="Editar"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-acao="excluir-curso" data-id="${c.id}" title="Excluir"><i class="bi bi-trash"></i></button>
        </td></tr>`).join('')
    : linhaVazia(3);

  $('cur-curso').innerHTML = opcoes(estado.cursos, (c) => c.id, (c) => c.nome, $('cur-curso').value, 'Selecione...');
}

function abrirCurso(c = null) {
  const f = $('form-curso');
  f.reset();
  f.classList.remove('was-validated');
  f.chave.value = c?.id ?? '';
  f.nome.value = c?.nome ?? '';
  f.creditos.value = c?.creditos ?? '';
  modais.curso.show();
}

async function salvarCurso(ev) {
  ev.preventDefault();
  const f = ev.target;
  f.classList.add('was-validated');
  if (!f.checkValidity()) return;
  const curso = new Curso({ id: f.chave.value ? Number(f.chave.value) : null, nome: f.nome.value, creditos: f.creditos.value });
  await executar(ev.submitter, () => curso.salvar(), 'Curso salvo.', modais.curso);
}

// ---------------------------------------------------------------------------
// Currículos
// ---------------------------------------------------------------------------
function renderCurriculos() {
  $('cur-periodo').innerHTML = opcoes(estado.periodos, (p) => p.id, (p) => p.semestre, $('cur-periodo').value, 'Selecione...');
  $('tb-curriculos').innerHTML = estado.curriculos.length
    ? estado.curriculos.map((c) => {
      const discs = estado.disciplinas.filter((d) => d.curriculoId === c.id);
      return `<tr><td class="fw-semibold">${esc(c.cursoNome)}</td><td>${esc(c.semestre)}</td><td>${discs.length}</td>
        <td>${discs.reduce((s, d) => s + d.creditos, 0)}</td>
        <td class="text-end"><button class="btn btn-sm btn-outline-danger" data-acao="excluir-curriculo" data-id="${c.id}" title="Excluir"><i class="bi bi-trash"></i></button></td></tr>`;
    }).join('')
    : linhaVazia(5, 'Nenhum currículo gerado.');
}

async function gerarCurriculo(ev) {
  ev.preventDefault();
  const cursoId = Number($('cur-curso').value);
  const periodoId = Number($('cur-periodo').value);
  if (!cursoId || !periodoId) {
    erro(new Error('Selecione o curso e o semestre.'));
    return;
  }
  await executar(ev.submitter, async () => {
    try {
      await estado.secretaria.gerarCurriculo(cursoId, periodoId);
    } catch (e) {
      throw new Error(/duplicate|unique/i.test(e.message) ? 'Já existe currículo deste curso para o semestre.' : e.message);
    }
  }, 'Currículo gerado. Agora cadastre as disciplinas na aba Disciplinas.');
}

// ---------------------------------------------------------------------------
// Disciplinas
// ---------------------------------------------------------------------------
function renderDisciplinas() {
  const filtro = $('filtro-disc-periodo');
  const selecionado = filtro.value || (estado.periodos.find((p) => p.estaAberto()) ?? estado.periodos[0])?.id || '';
  filtro.innerHTML = opcoes(estado.periodos, (p) => p.id, (p) => p.semestre, selecionado, 'Todos os semestres');

  const lista = estado.disciplinas.filter((d) => !filtro.value || String(d.periodoId) === filtro.value);
  $('tb-disciplinas').innerHTML = lista.length
    ? lista.map((d) => `<tr>
        <td class="fw-semibold">${esc(d.codigo)}</td><td>${esc(d.nome)}</td>
        <td><small>${esc(d.cursoNome)}<br><span class="text-body-secondary">${esc(d.semestre)}</span></small></td>
        <td>${d.creditos}</td><td class="text-nowrap">${moeda(d.valor)}</td>
        <td>${d.professorNome ? esc(d.professorNome) : '<span class="text-danger small">Sem professor</span>'}</td>
        <td>${barraVagas(d.qtdMatriculados)}</td><td>${badge(d.status)}</td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-secondary" data-acao="alunos-disciplina" data-id="${d.id}" title="Alunos matriculados"><i class="bi bi-people"></i></button>
          <button class="btn btn-sm btn-outline-primary" data-acao="editar-disciplina" data-id="${d.id}" title="Editar"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-acao="excluir-disciplina" data-id="${d.id}" title="Excluir"><i class="bi bi-trash"></i></button>
        </td></tr>`).join('')
    : linhaVazia(9, 'Nenhuma disciplina cadastrada.');
}

function abrirDisciplina(d = null) {
  if (!estado.curriculos.length) {
    erro(new Error('Gere um currículo (curso + semestre) antes de cadastrar disciplinas.'));
    return;
  }
  const f = $('form-disciplina');
  f.reset();
  f.classList.remove('was-validated');
  f.chave.value = d?.id ?? '';
  f.curriculo.innerHTML = opcoes(estado.curriculos, (c) => c.id, (c) => c.descricao, d?.curriculoId, 'Selecione...');
  f.professor.innerHTML = opcoes(professores(), (p) => p.id, (p) => p.nome, d?.professorId, 'A definir');
  f.codigo.value = d?.codigo ?? '';
  f.nome.value = d?.nome ?? '';
  f.creditos.value = d?.creditos ?? 4;
  f.valor.value = d?.valor ?? 0;
  f.status.value = d?.status ?? 'ABERTA';
  modais.disciplina.show();
}

async function salvarDisciplina(ev) {
  ev.preventDefault();
  const f = ev.target;
  f.classList.add('was-validated');
  if (!f.checkValidity()) return;
  const disciplina = new Disciplina({
    id: f.chave.value ? Number(f.chave.value) : null,
    curriculo_id: Number(f.curriculo.value),
    professor_id: f.professor.value || null,
    codigo: f.codigo.value,
    nome: f.nome.value,
    creditos: f.creditos.value,
    valor: f.valor.value,
    status: f.status.value,
  });
  await executar(ev.submitter, async () => {
    try {
      await disciplina.salvar();
    } catch (e) {
      throw new Error(/duplicate|unique/i.test(e.message) ? 'Já existe uma disciplina com este código neste currículo.' : e.message);
    }
  }, 'Disciplina salva.', modais.disciplina);
}

async function verAlunos(d) {
  $('alunos-titulo').textContent = `${d.codigo} — ${d.nome} (${d.semestre})`;
  $('tb-alunos').innerHTML = '<tr><td colspan="5" class="text-center py-4"><span class="spinner-border spinner-border-sm"></span></td></tr>';
  modais.alunos.show();
  try {
    const alunos = await d.listarAlunos();
    $('tb-alunos').innerHTML = alunos.length
      ? alunos.map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.nome)}</td><td>${esc(a.matricula ?? '—')}</td><td>${esc(a.email)}</td><td>${badge(a.tipoMatricula)}</td></tr>`).join('')
      : linhaVazia(5, 'Nenhum aluno matriculado.');
  } catch (e) {
    erro(e);
  }
}

// ---------------------------------------------------------------------------
// Usuários
// ---------------------------------------------------------------------------
function renderUsuarios() {
  const tipo = $('filtro-tipo').value;
  const lista = estado.usuarios.filter((u) => !tipo || u.tipo === tipo);
  $('tb-usuarios').innerHTML = lista.length
    ? lista.map((u) => `<tr><td class="fw-semibold">${esc(u.nome)}</td><td>${esc(u.email)}</td><td>${badge(u.tipo)}</td>
        <td>${esc(u.matricula ?? '—')}</td><td><small>${esc(u.curso_nome ?? '—')}</small></td>
        <td class="text-end"><button class="btn btn-sm btn-outline-primary" data-acao="editar-usuario" data-id="${u.id}" title="Editar"><i class="bi bi-pencil"></i></button></td></tr>`).join('')
    : linhaVazia(6);
}

function ajustarCamposUsuario() {
  const f = $('form-usuario');
  $('grupo-curso').classList.toggle('d-none', f.tipo.value !== 'ALUNO');
}

function abrirUsuario(u = null) {
  const f = $('form-usuario');
  f.reset();
  f.classList.remove('was-validated');
  const novo = !u;
  $('usuario-titulo').textContent = novo ? 'Novo usuário' : 'Editar usuário';
  f.chave.value = u?.id ?? '';
  f.tipo.value = u?.tipo ?? 'ALUNO';
  f.nome.value = u?.nome ?? '';
  f.email.value = u?.email ?? '';
  f.email.disabled = !novo;
  f.senha.required = novo;
  $('grupo-senha').classList.toggle('d-none', !novo);
  f.matricula.value = u?.matricula ?? '';
  f.curso.innerHTML = opcoes(estado.cursos, (c) => c.id, (c) => c.nome, u?.curso_id, 'Sem curso');
  ajustarCamposUsuario();
  modais.usuario.show();
}

async function salvarUsuario(ev) {
  ev.preventDefault();
  const f = ev.target;
  f.classList.add('was-validated');
  if (!f.checkValidity()) return;
  const dados = {
    nome: f.nome.value,
    email: f.email.value,
    senha: f.senha.value,
    tipo: f.tipo.value,
    matricula: f.matricula.value,
    cursoId: f.curso.value ? Number(f.curso.value) : null,
  };
  const acao = f.chave.value
    ? () => estado.secretaria.atualizarUsuario(f.chave.value, dados)
    : () => estado.secretaria.cadastrarUsuario(dados);
  await executar(ev.submitter, async () => {
    try {
      await acao();
    } catch (e) {
      throw new Error(/duplicate|unique/i.test(e.message) ? 'Matrícula/registro já utilizado por outro usuário.' : e.message);
    }
  }, f.chave.value ? 'Usuário atualizado.' : 'Usuário cadastrado.', modais.usuario);
}

// ---------------------------------------------------------------------------
// Cobranças
// ---------------------------------------------------------------------------
function renderCobrancas() {
  $('tb-cobrancas').innerHTML = estado.cobrancas.length
    ? estado.cobrancas.map((c) => `<tr><td>${esc(c.alunoNome)}</td><td>${esc(c.alunoMatricula || '—')}</td><td>${esc(c.semestre)}</td>
        <td>${c.qtdDisciplinas}</td><td class="fw-semibold">${moeda(c.valorTotal)}</td><td>${dataHora(c.notificadoEm)}</td></tr>`).join('')
    : linhaVazia(6, 'Nenhuma notificação de cobrança.');
}

function exportarCobrancas() {
  baixarCsv('cobrancas.csv', [
    ['Aluno', 'Matrícula', 'Semestre', 'Disciplinas', 'Valor total', 'Notificado em'],
    ...estado.cobrancas.map((c) => [c.alunoNome, c.alunoMatricula, c.semestre, c.qtdDisciplinas, c.valorTotal.toFixed(2).replace('.', ','), dataHora(c.notificadoEm)]),
  ]);
}

// ---------------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------------
async function executar(botao, acao, sucesso, modal = null) {
  try {
    await comCarregamento(botao, acao);
    modal?.hide();
    toast(sucesso);
    await recarregar();
  } catch (e) {
    erro(e);
  }
}

async function excluir(mensagem, acao, sucesso) {
  if (!(await confirmar(mensagem, { titulo: 'Excluir', botao: 'Excluir' }))) return;
  await executar(null, acao, sucesso);
}

function registrarEventos() {
  $('btn-novo-periodo').addEventListener('click', () => abrirPeriodo());
  $('btn-novo-curso').addEventListener('click', () => abrirCurso());
  $('btn-nova-disciplina').addEventListener('click', () => abrirDisciplina());
  $('btn-novo-usuario').addEventListener('click', () => abrirUsuario());
  $('btn-csv-cobrancas').addEventListener('click', exportarCobrancas);
  $('form-periodo').addEventListener('submit', salvarPeriodo);
  $('form-curso').addEventListener('submit', salvarCurso);
  $('form-disciplina').addEventListener('submit', salvarDisciplina);
  $('form-usuario').addEventListener('submit', salvarUsuario);
  $('form-curriculo').addEventListener('submit', gerarCurriculo);
  $('filtro-disc-periodo').addEventListener('change', renderDisciplinas);
  $('filtro-tipo').addEventListener('change', renderUsuarios);
  $('usu-tipo').addEventListener('change', ajustarCamposUsuario);

  const busca = (lista, id) => lista.find((x) => String(x.id) === String(id));
  const acoes = {
    'editar-periodo': (id) => abrirPeriodo(busca(estado.periodos, id)),
    'encerrar-periodo': (id) => encerrarPeriodo(busca(estado.periodos, id)),
    'excluir-periodo': (id) => {
      const p = busca(estado.periodos, id);
      return excluir(`Excluir o período ${p.semestre}? Currículos, disciplinas e matrículas desse semestre também serão removidos.`, () => p.excluir(), 'Período excluído.');
    },
    'editar-curso': (id) => abrirCurso(busca(estado.cursos, id)),
    'excluir-curso': (id) => {
      const c = busca(estado.cursos, id);
      return excluir(`Excluir o curso ${c.nome}? Seus currículos e disciplinas também serão removidos.`, () => c.excluir(), 'Curso excluído.');
    },
    'excluir-curriculo': (id) => {
      const c = busca(estado.curriculos, id);
      return excluir(`Excluir o currículo ${c.descricao} e todas as suas disciplinas?`, () => c.excluir(), 'Currículo excluído.');
    },
    'alunos-disciplina': (id) => verAlunos(busca(estado.disciplinas, id)),
    'editar-disciplina': (id) => abrirDisciplina(busca(estado.disciplinas, id)),
    'excluir-disciplina': (id) => {
      const d = busca(estado.disciplinas, id);
      return excluir(`Excluir a disciplina ${d.codigo} — ${d.nome}? As matrículas nela também serão removidas.`, () => d.excluir(), 'Disciplina excluída.');
    },
    'editar-usuario': (id) => abrirUsuario(busca(estado.usuarios, id)),
  };
  document.querySelector('main').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-acao]');
    if (btn) acoes[btn.dataset.acao]?.(btn.dataset.id);
  });
}

iniciar();
