import { supabase, verificar } from '../supabaseClient.js';

export class Disciplina {
  static MAX_ALUNOS = 60;
  static MIN_ALUNOS = 3;
  static STATUS = { ABERTA: 'ABERTA', ATIVA: 'ATIVA', CANCELADA: 'CANCELADA' };

  constructor(row = {}) {
    this.id = row.id ?? null;
    this.curriculoId = row.curriculo_id ?? null;
    this.professorId = row.professor_id ?? null;
    this.codigo = row.codigo ?? '';
    this.nome = row.nome ?? '';
    this.creditos = Number(row.creditos ?? 0);
    this.valor = Number(row.valor ?? 0);
    this.status = row.status ?? Disciplina.STATUS.ABERTA;
    // campos vindos da view vw_disciplinas
    this.cursoId = row.curso_id ?? null;
    this.cursoNome = row.curso_nome ?? '';
    this.periodoId = row.periodo_id ?? null;
    this.semestre = row.semestre ?? '';
    this.professorNome = row.professor_nome ?? null;
    this.qtdMatriculados = Number(row.qtd_matriculados ?? 0);
  }

  vagasRestantes() {
    return Math.max(0, Disciplina.MAX_ALUNOS - this.qtdMatriculados);
  }

  estaLotada() {
    return this.qtdMatriculados >= Disciplina.MAX_ALUNOS;
  }

  /** true se a disciplina pode receber novas matrículas. */
  aceitaMatriculas() {
    return this.status === Disciplina.STATUS.ABERTA && !this.estaLotada();
  }

  /** true se já atingiu o mínimo de alunos para ficar ativa. */
  atingiuMinimo() {
    return this.qtdMatriculados >= Disciplina.MIN_ALUNOS;
  }

  /** Lista disciplinas (com nº de matriculados). Filtros: periodoId, cursoId, professorId. */
  static async listar({ periodoId, cursoId, professorId } = {}) {
    let q = supabase.from('vw_disciplinas').select('*');
    if (periodoId) q = q.eq('periodo_id', periodoId);
    if (cursoId) q = q.eq('curso_id', cursoId);
    if (professorId) q = q.eq('professor_id', professorId);
    const rows = verificar(await q.order('semestre', { ascending: false }).order('codigo'));
    return rows.map((r) => new Disciplina(r));
  }

  async salvar() {
    if (!this.curriculoId) throw new Error('Selecione o currículo (curso/semestre).');
    if (!this.codigo.trim() || !this.nome.trim()) throw new Error('Informe código e nome da disciplina.');
    if (!(this.creditos > 0)) throw new Error('Créditos devem ser maiores que zero.');
    if (this.valor < 0) throw new Error('Valor não pode ser negativo.');
    const dados = {
      curriculo_id: this.curriculoId,
      professor_id: this.professorId || null,
      codigo: this.codigo.trim().toUpperCase(),
      nome: this.nome.trim(),
      creditos: this.creditos,
      valor: this.valor,
      status: this.status,
    };
    const query = this.id
      ? supabase.from('disciplinas').update(dados).eq('id', this.id)
      : supabase.from('disciplinas').insert(dados);
    const [row] = verificar(await query.select());
    this.id = row.id;
    return this;
  }

  async excluir() {
    verificar(await supabase.from('disciplinas').delete().eq('id', this.id));
  }

  /** Alunos com matrícula ativa nesta disciplina (professor / secretaria). */
  async listarAlunos() {
    const rows = verificar(
      await supabase
        .from('matriculas')
        .select('id, tipo, created_at, aluno:profiles(id, nome, email, matricula)')
        .eq('disciplina_id', this.id)
        .eq('status', 'ATIVA')
        .order('created_at'),
    );
    return rows
      .map((r) => ({ ...r.aluno, tipoMatricula: r.tipo, dataMatricula: new Date(r.created_at) }))
      .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  }
}
