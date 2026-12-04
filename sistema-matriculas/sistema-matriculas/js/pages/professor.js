import { AuthService } from '../services/AuthService.js';
import { Disciplina } from '../models/Disciplina.js';
import {
  esc, badge, barraVagas, dataHora, erro, linhaVazia, montarNavbar, baixarCsv,
} from '../ui.js';

const $ = (id) => document.getElementById(id);
const estado = { professor: null, disciplinas: [], atual: null, alunos: [] };
let modal;

async function iniciar() {
  const professor = await AuthService.protegerPagina('PROFESSOR');
  if (!professor) return;
  estado.professor = professor;
  montarNavbar(professor, () => AuthService.logout());
  modal = new bootstrap.Modal($('modal-alunos'));

  $('sel-semestre').addEventListener('change', render);
  $('lista-disciplinas').addEventListener('click', aoClicarVerAlunos);
  $('btn-imprimir').addEventListener('click', () => window.print());
  $('btn-csv').addEventListener('click', exportarCsv);

  try {
    estado.disciplinas = await professor.listarDisciplinas();
    const semestres = [...new Set(estado.disciplinas.map((d) => d.semestre))];
    $('sel-semestre').innerHTML = `<option value="">Todos</option>${semestres.map((s, i) => `<option ${i === 0 ? 'selected' : ''}>${esc(s)}</option>`).join('')}`;
    render();
  } catch (e) {
    erro(e);
  }
}

function render() {
  const semestre = $('sel-semestre').value;
  const lista = estado.disciplinas.filter((d) => !semestre || d.semestre === semestre);
  if (!lista.length) {
    $('lista-disciplinas').innerHTML = `<div class="col-12"><div class="card"><div class="card-body text-center text-body-secondary py-5">
      <i class="bi bi-inbox fs-1 d-block mb-2"></i>Nenhuma disciplina atribuída a você${semestre ? ' neste semestre' : ''}.</div></div></div>`;
    return;
  }
  $('lista-disciplinas').innerHTML = lista.map((d) => `
    <div class="col-md-6 col-xl-4">
      <div class="card disciplina-card h-100">
        <div class="card-body d-flex flex-column">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <span class="badge text-bg-light border">${esc(d.codigo)}</span>${badge(d.status)}
          </div>
          <h2 class="h5">${esc(d.nome)}</h2>
          <p class="small text-body-secondary mb-3">${esc(d.cursoNome)} · ${esc(d.semestre)} · ${d.creditos} créditos</p>
          ${barraVagas(d.qtdMatriculados, Disciplina.MAX_ALUNOS, Disciplina.MIN_ALUNOS)}
          <small class="mt-1 ${d.atingiuMinimo() ? 'text-success' : 'text-warning-emphasis'}">
            ${d.atingiuMinimo() ? '<i class="bi bi-check-circle"></i> Mínimo de 3 alunos atingido' : '<i class="bi bi-exclamation-triangle"></i> Abaixo do mínimo de 3 alunos'}
          </small>
          <div class="mt-auto pt-3">
            <button class="btn btn-primary w-100" data-ver="${d.id}">
              <i class="bi bi-people-fill me-1"></i> Ver alunos (${d.qtdMatriculados})
            </button>
          </div>
        </div>
      </div>
    </div>`).join('');
}

async function aoClicarVerAlunos(ev) {
  const btn = ev.target.closest('[data-ver]');
  if (!btn) return;
  const disciplina = estado.disciplinas.find((d) => String(d.id) === btn.dataset.ver);
  estado.atual = disciplina;
  $('modal-alunos-titulo').textContent = `${disciplina.codigo} — ${disciplina.nome}`;
  $('modal-alunos-sub').textContent = `${disciplina.cursoNome} · ${disciplina.semestre}`;
  $('tb-alunos').innerHTML = '<tr><td colspan="6" class="text-center py-4"><span class="spinner-border spinner-border-sm"></span></td></tr>';
  modal.show();
  try {
    estado.alunos = await estado.professor.listarAlunos(disciplina);
    $('tb-alunos').innerHTML = estado.alunos.length
      ? estado.alunos.map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.nome)}</td><td>${esc(a.matricula ?? '—')}</td>
          <td>${esc(a.email)}</td><td>${badge(a.tipoMatricula)}</td><td>${dataHora(a.dataMatricula)}</td></tr>`).join('')
      : linhaVazia(6, 'Nenhum aluno matriculado nesta disciplina.');
  } catch (e) {
    erro(e);
  }
}

function exportarCsv() {
  const d = estado.atual;
  if (!d) return;
  baixarCsv(`alunos-${d.codigo}-${d.semestre.replace('/', '-')}.csv`, [
    ['Nome', 'Matrícula', 'E-mail', 'Tipo', 'Inscrito em'],
    ...estado.alunos.map((a) => [a.nome, a.matricula, a.email, a.tipoMatricula, dataHora(a.dataMatricula)]),
  ]);
}

iniciar();
