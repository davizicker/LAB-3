export class Cobranca {
  constructor(row = {}) {
    this.id = row.id ?? null;
    this.alunoId = row.aluno_id ?? null;
    this.periodoId = row.periodo_id ?? null;
    this.qtdDisciplinas = Number(row.qtd_disciplinas ?? 0);
    this.valorTotal = Number(row.valor_total ?? 0);
    this.notificadoEm = row.notificado_em ? new Date(row.notificado_em) : null;
    this.semestre = row.periodos_matricula?.semestre ?? '';
    this.alunoNome = row.aluno?.nome ?? '';
    this.alunoMatricula = row.aluno?.matricula ?? '';
  }
}
