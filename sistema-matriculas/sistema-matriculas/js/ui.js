// Utilitários de interface (Bootstrap 5)

export function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const moeda = (v) => fmtMoeda.format(Number(v) || 0);
export const dataHora = (d) => (d ? fmtData.format(new Date(d)) : '—');

/** Converte Date para o formato aceito por <input type="datetime-local">. */
export function paraInputData(d) {
  if (!d) return '';
  const dt = new Date(d);
  return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const CORES_STATUS = {
  ABERTA: 'primary', ATIVA: 'success', CANCELADA: 'danger',
  Aberto: 'success', Agendado: 'info', 'Prazo esgotado': 'warning', Encerrado: 'secondary',
  OBRIGATORIA: 'primary', OPTATIVA: 'info',
  ALUNO: 'primary', PROFESSOR: 'success', SECRETARIA: 'dark',
};
const TEXTOS = { OBRIGATORIA: 'Obrigatória', OPTATIVA: 'Optativa', ABERTA: 'Aberta', ATIVA: 'Ativa', CANCELADA: 'Cancelada', ALUNO: 'Aluno', PROFESSOR: 'Professor', SECRETARIA: 'Secretaria' };

export function badge(valor, texto = null) {
  const cor = CORES_STATUS[valor] ?? 'secondary';
  return `<span class="badge text-bg-${cor}">${esc(texto ?? TEXTOS[valor] ?? valor)}</span>`;
}

/** Barra de ocupação da disciplina (x/60), destacando o mínimo de 3 alunos. */
export function barraVagas(qtd, max = 60, min = 3) {
  const pct = Math.min(100, Math.round((qtd / max) * 100));
  const cor = qtd >= max ? 'bg-danger' : qtd < min ? 'bg-warning' : 'bg-success';
  return `<div class="d-flex align-items-center gap-2 vagas">
      <div class="progress flex-grow-1" role="progressbar" aria-valuenow="${qtd}" aria-valuemin="0" aria-valuemax="${max}">
        <div class="progress-bar ${cor}" style="width:${Math.max(pct, 3)}%"></div>
      </div>
      <small class="text-nowrap">${qtd}/${max}</small>
    </div>`;
}

export function toast(mensagem, tipo = 'success') {
  let area = document.getElementById('toast-area');
  if (!area) {
    area = document.createElement('div');
    area.id = 'toast-area';
    area.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    document.body.appendChild(area);
  }
  const el = document.createElement('div');
  el.className = `toast align-items-center text-bg-${tipo} border-0`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(mensagem)}</div>
    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar"></button></div>`;
  area.appendChild(el);
  while (area.children.length > 3) area.firstElementChild.remove();
  const t = new bootstrap.Toast(el, { delay: tipo === 'danger' ? 6000 : 3500 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  t.show();
}

export const erro = (e) => toast(e?.message ?? String(e), 'danger');

/** Modal de confirmação. Retorna Promise<boolean>. */
export function confirmar(mensagem, { titulo = 'Confirmação', botao = 'Confirmar', cor = 'danger' } = {}) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'modal fade';
    el.tabIndex = -1;
    el.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content">
      <div class="modal-header"><h5 class="modal-title">${esc(titulo)}</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button></div>
      <div class="modal-body">${esc(mensagem)}</div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Voltar</button>
        <button type="button" class="btn btn-${cor}" data-ok>${esc(botao)}</button>
      </div></div></div>`;
    document.body.appendChild(el);
    const modal = new bootstrap.Modal(el);
    let ok = false;
    el.querySelector('[data-ok]').addEventListener('click', () => { ok = true; modal.hide(); });
    el.addEventListener('hidden.bs.modal', () => { el.remove(); resolve(ok); });
    modal.show();
  });
}

/** Desabilita o botão e mostra spinner enquanto a ação executa. */
export async function comCarregamento(botao, acao) {
  const html = botao?.innerHTML;
  if (botao) {
    botao.disabled = true;
    botao.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>';
  }
  try {
    return await acao();
  } finally {
    if (botao) {
      botao.disabled = false;
      botao.innerHTML = html;
    }
  }
}

export function linhaVazia(colunas, texto = 'Nenhum registro encontrado.') {
  return `<tr><td colspan="${colunas}" class="text-center text-body-secondary py-4">${esc(texto)}</td></tr>`;
}

/** Preenche o cabeçalho (navbar) com os dados do usuário logado. */
export function montarNavbar(usuario, aoSair) {
  document.getElementById('nav-usuario').textContent = usuario.nome;
  document.getElementById('nav-tipo').innerHTML = badge(usuario.tipo);
  document.getElementById('btn-sair').addEventListener('click', aoSair);
  document.body.classList.remove('carregando');
}

export function opcoes(lista, valorFn, textoFn, selecionado = null, vazio = null) {
  const inicio = vazio !== null ? `<option value="">${esc(vazio)}</option>` : '';
  return inicio + lista.map((i) => {
    const v = valorFn(i);
    return `<option value="${esc(v)}" ${String(v) === String(selecionado ?? '') ? 'selected' : ''}>${esc(textoFn(i))}</option>`;
  }).join('');
}

/** Baixa um CSV a partir de uma matriz de linhas. */
export function baixarCsv(nomeArquivo, linhas) {
  const csv = linhas.map((l) => l.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nomeArquivo });
  a.click();
  URL.revokeObjectURL(a.href);
}
