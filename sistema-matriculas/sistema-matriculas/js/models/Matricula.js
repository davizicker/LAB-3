export class Matricula {
  static TIPOS = { OBRIGATORIA: 'OBRIGATORIA', OPTATIVA: 'OPTATIVA' };
  static STATUS = { ATIVA: 'ATIVA', CANCELADA: 'CANCELADA' };

  constructor(row = {}) {
    this.id = row.id ?? null;
    this.alunoId = row.aluno_id ?? null;
    this.disciplinaId = row.disciplina_id ?? null;
    this.tipo = row.tipo;
    this.status = row.status ?? Matricula.STATUS.ATIVA;
    this.dataMatricula = row.created_at ? new Date(row.created_at) : null;
    this.canceladaEm = row.cancelada_em ? new Date(row.cancelada_em) : null;
    this.disciplina = row.disciplina ?? null; // instância de Disciplina, quando carregada
  }

  estaAtiva() {
    return this.status === Matricula.STATUS.ATIVA;
  }

  get tipoDescricao() {
    return this.tipo === Matricula.TIPOS.OBRIGATORIA ? '1ª opção (obrigatória)' : 'Optativa';
  }
}
