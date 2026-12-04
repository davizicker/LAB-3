import { supabase, verificar } from '../supabaseClient.js';

/** Período em que alunos podem se matricular ou cancelar matrículas. */
export class PeriodoMatricula {
  constructor({ id = null, semestre = '', data_inicio = null, data_fim = null, encerrado = false } = {}) {
    this.id = id;
    this.semestre = semestre;
    this.dataInicio = data_inicio ? new Date(data_inicio) : null;
    this.dataFim = data_fim ? new Date(data_fim) : null;
    this.encerrado = encerrado;
  }

  estaAberto(agora = new Date()) {
    return !this.encerrado && this.dataInicio <= agora && agora <= this.dataFim;
  }

  get situacao() {
    if (this.encerrado) return 'Encerrado';
    const agora = new Date();
    if (agora < this.dataInicio) return 'Agendado';
    if (agora > this.dataFim) return 'Prazo esgotado';
    return 'Aberto';
  }

  static async listar() {
    const rows = verificar(await supabase.from('periodos_matricula').select('*').order('semestre', { ascending: false }));
    return rows.map((r) => new PeriodoMatricula(r));
  }

  static async buscarAbertos() {
    return (await PeriodoMatricula.listar()).filter((p) => p.estaAberto());
  }

  async salvar() {
    if (!/^\d{4}\/[12]$/.test(this.semestre)) throw new Error('Semestre deve estar no formato AAAA/1 ou AAAA/2.');
    if (!this.dataInicio || !this.dataFim || this.dataFim <= this.dataInicio) {
      throw new Error('A data de fim deve ser posterior à data de início.');
    }
    const dados = {
      semestre: this.semestre,
      data_inicio: this.dataInicio.toISOString(),
      data_fim: this.dataFim.toISOString(),
    };
    const query = this.id
      ? supabase.from('periodos_matricula').update(dados).eq('id', this.id)
      : supabase.from('periodos_matricula').insert(dados);
    const [row] = verificar(await query.select());
    Object.assign(this, new PeriodoMatricula(row));
    return this;
  }

  async excluir() {
    verificar(await supabase.from('periodos_matricula').delete().eq('id', this.id));
  }
}
