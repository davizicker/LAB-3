import { AuthService } from '../services/AuthService.js';
import { PeriodoMatricula } from '../models/PeriodoMatricula.js';
import { Disciplina } from '../models/Disciplina.js';
import { Curso } from '../models/Curso.js';
import { Matricula } from '../models/Matricula.js';
import { Aluno } from '../models/Aluno.js';
import {
  esc, moeda, dataHora, badge, barraVagas, toast, erro, confirmar, comCarregamento, linhaVazia, montarNavbar, opcoes,
} from '../ui.js';

const estado = {
  aluno: null,
  periodos: [],
  periodo: null,
  cursos: [],
  disciplinas: [],
  matriculas: [],
  cobrancas: [],
};

const $ = (id) => document.getElementById(id);

async function iniciar() {
  const aluno = await AuthService.protegerPagina('ALUNO');
  if (!aluno) return;
  estado.aluno = aluno;
  montarNavbar(aluno, () => AuthService.logout());

  $('aluno-nome').textContent = aluno.primeiroNome;
  $('aluno-info').textContent = [aluno.matricula && `Matrícula ${aluno.matricula}`, aluno.cursoNome].filter(Boolean).join(' · ');

  try {
    [estado.periodos, estado.cursos] = await Promise.all([PeriodoMatricula.listar(), Curso.listar()]);
    estado.periodo = estado.periodos.find((p) => p.estaAberto())
      ?? estado.periodos.find((p) => p.dataInicio <= new Date())
      ?? estado.periodos[0] ?? null;

    $('sel-periodo').innerHTML = estado.periodos.length
      ? opcoes(estado.periodos, (p) => p.id, (p) => `${p.semestre} (${p.situacao})`, estado.periodo?.id)
      : '<option>Nenhum semestre cadastrado</option>';
    $('sel-curso').innerHTML = opcoes(estado.cursos, (c) => c.id, (c) => c.nome, aluno.cursoId, 'Todos os cursos');

    $('sel-periodo').addEventListener('change', async (e) => {
      estado.periodo = estado.periodos.find((p) => String(p.id) === e.target.value);
      await carregar();
    });
    $('sel-curso').addEventListener('change', renderDisciplinas);
    $('busca').addEventListener('input', renderDisciplinas);
    $('tb-disciplinas').addEventListener('click', aoClicarMatricular);
    $('tb-matriculas').addEventListener('click', aoClicarCancelar);

    await carregar();
  } catch (e) {
    erro(e);
  }
}

async function carregar() {
  const periodoId = estado.periodo?.id;
  [estado.disciplinas, estado.matriculas, estado.cobrancas] = await Promise.all([
    periodoId ? Disciplina.listar({ periodoId }) : [],
    estado.aluno.listarMatriculas(),
    estado.aluno.listarCobrancas(),
  ]);
  render();
}

function render() {
  renderPeriodo();
  renderIndicadores();
  renderMatriculas();
  renderDisciplinas();
  renderCobrancas();
}

function renderPeriodo() {
  const p = estado.periodo;
  const el = $('alerta-periodo');
  if (!p) {
    el.className = 'alert alert-secondary';
    el.textContent = 'Nenhum período de matrículas cadastrado pela secretaria.';
    return;
  }
  const aberto = p.estaAberto();
  el.className = `alert d-flex align-items-center gap-2 alert-${aberto ? 'success' : 'secondary'}`;
  el.innerHTML = `<i class="bi ${aberto ? 'bi-unlock-fill' : 'bi-lock-fill'}"></i>
    <div>Período de matrículas <strong>${esc(p.semestre)}</strong>: ${dataHora(p.dataInicio)} até ${dataHora(p.dataFim)}
    — ${badge(p.situacao)} ${aberto ? 'Você pode se matricular e cancelar matrículas.' : 'Matrículas e cancelamentos indisponíveis.'}</div>`;
}

function matriculasDoPeriodo() {
  return estado.matriculas
    .filter((m) => m.estaAtiva() && m.disciplina?.periodoId === estado.periodo?.id)
    .sort((a, b) => a.disciplina.codigo.localeCompare(b.disciplina.codigo));
}

function renderIndicadores() {
  const cont = estado.aluno.contarPorTipo(estado.matriculas, estado.periodo?.id);
  const ativas = matriculasDoPeriodo();
  $('qtd-obrig').textContent = `${cont.OBRIGATORIA}/${Aluno.MAX_OBRIGATORIAS}`;
  $('qtd-opt').textContent = `${cont.OPTATIVA}/${Aluno.MAX_OPTATIVAS}`;
  $('qtd-creditos').textContent = ativas.reduce((s, m) => s + m.disciplina.creditos, 0);
  const cob = estado.cobrancas.find((c) => c.periodoId === estado.periodo?.id);
  $('valor-cobranca').textContent = moeda(cob?.valorTotal ?? 0);
}

function renderMatriculas() {
  const lista = matriculasDoPeriodo();
  const aberto = estado.periodo?.estaAberto();
  $('tb-matriculas').innerHTML = lista.length
    ? lista.map((m) => {
      const d = m.disciplina;
      return `<tr>
        <td class="fw-semibold">${esc(d.codigo)}</td>
        <td>${esc(d.nome)}</td>
        <td>${badge(m.tipo)}</td>
        <td>${esc(d.professorNome ?? 'A definir')}</td>
        <td>${d.creditos}</td>
        <td>${badge(d.status)} <small class="text-body-secondary ms-1">${d.qtdMatriculados} inscrito(s)</small></td>
        <td class="text-end">${aberto
          ? `<button class="btn btn-sm btn-outline-danger" data-cancelar="${m.id}"><i class="bi bi-x-circle"></i> Cancelar</button>`
          : '—'}</td>
      </tr>`;
    }).join('')
    : linhaVazia(7, 'Você ainda não possui matrículas neste semestre.');
}

function renderDisciplinas() {
  const cursoId = $('sel-curso').value;
  const termo = $('busca').value.trim().toLowerCase();
  const aberto = estado.periodo?.estaAberto();
  const cont = estado.aluno.contarPorTipo(estado.matriculas, estado.periodo?.id);
  const jaMatriculado = new Set(matriculasDoPeriodo().map((m) => m.disciplinaId));

  const lista = estado.disciplinas.filter((d) => (!cursoId || String(d.cursoId) === cursoId)
    && (!termo || `${d.codigo} ${d.nome}`.toLowerCase().includes(termo)));

  $('tb-disciplinas').innerHTML = lista.length
    ? lista.map((d) => {
      let acoes;
      if (jaMatriculado.has(d.id)) {
        acoes = '<span class="badge text-bg-success"><i class="bi bi-check-lg"></i> Matriculado</span>';
      } else if (!aberto || !d.aceitaMatriculas()) {
        acoes = `<small class="text-body-secondary">${d.estaLotada() ? 'Lotada' : 'Indisponível'}</small>`;
      } else {
        acoes = `<div class="btn-group btn-group-sm">
          <button class="btn btn-primary" data-matricular="${d.id}" data-tipo="OBRIGATORIA" ${cont.OBRIGATORIA >= Aluno.MAX_OBRIGATORIAS ? 'disabled' : ''}>Obrigatória</button>
          <button class="btn btn-outline-primary" data-matricular="${d.id}" data-tipo="OPTATIVA" ${cont.OPTATIVA >= Aluno.MAX_OPTATIVAS ? 'disabled' : ''}>Optativa</button>
        </div>`;
      }
      return `<tr>
        <td class="fw-semibold">${esc(d.codigo)}</td>
        <td>${esc(d.nome)}</td>
        <td><small>${esc(d.cursoNome)}</small></td>
        <td>${d.creditos}</td>
        <td>${esc(d.professorNome ?? 'A definir')}</td>
        <td class="text-nowrap">${moeda(d.valor)}</td>
        <td>${barraVagas(d.qtdMatriculados, Disciplina.MAX_ALUNOS, Disciplina.MIN_ALUNOS)}</td>
        <td>${badge(d.status)}</td>
        <td class="text-end text-nowrap">${acoes}</td>
      </tr>`;
    }).join('')
    : linhaVazia(9, 'Nenhuma disciplina encontrada para este semestre/filtro.');
}

function renderCobrancas() {
  $('tb-cobrancas').innerHTML = estado.cobrancas.length
    ? estado.cobrancas.map((c) => `<tr>
        <td>${esc(c.semestre)}</td><td>${c.qtdDisciplinas}</td>
        <td class="fw-semibold">${moeda(c.valorTotal)}</td><td>${dataHora(c.notificadoEm)}</td></tr>`).join('')
    : linhaVazia(4, 'Nenhuma notificação enviada ao Sistema de Cobranças ainda.');
}

async function aoClicarMatricular(ev) {
  const btn = ev.target.closest('[data-matricular]');
  if (!btn) return;
  const disciplina = estado.disciplinas.find((d) => String(d.id) === btn.dataset.matricular);
  const tipo = btn.dataset.tipo;
  try {
    await comCarregamento(btn, () => estado.aluno.matricular(disciplina, tipo, estado.matriculas));
    toast(`Matrícula em ${disciplina.nome} realizada como ${tipo === Matricula.TIPOS.OBRIGATORIA ? 'obrigatória' : 'optativa'}.`);
    await carregar();
  } catch (e) {
    erro(e);
    await carregar().catch(() => {});
  }
}

async function aoClicarCancelar(ev) {
  const btn = ev.target.closest('[data-cancelar]');
  if (!btn) return;
  const matricula = estado.matriculas.find((m) => String(m.id) === btn.dataset.cancelar);
  const ok = await confirmar(`Deseja cancelar sua matrícula em ${matricula.disciplina.nome}?`, {
    titulo: 'Cancelar matrícula', botao: 'Cancelar matrícula',
  });
  if (!ok) return;
  try {
    await comCarregamento(btn, () => estado.aluno.cancelarMatricula(matricula));
    toast('Matrícula cancelada.');
    await carregar();
  } catch (e) {
    erro(e);
  }
}

iniciar();
