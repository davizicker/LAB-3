import { supabase, verificar } from '../supabaseClient.js';

/** Currículo de um curso em um semestre: conjunto de disciplinas ofertadas. */
export class Curriculo {
  constructor({ id = null, curso_id = null, periodo_id = null, cursos = null, periodos_matricula = null } = {}) {
    this.id = id;
    this.cursoId = curso_id;
    this.periodoId = periodo_id;
    this.cursoNome = cursos?.nome ?? '';
    this.semestre = periodos_matricula?.semestre ?? '';
    this.disciplinas = [];
  }

  get descricao() {
    return `${this.cursoNome} — ${this.semestre}`;
  }

  static async listar() {
    const rows = verificar(
      await supabase.from('curriculos').select('*, cursos(nome), periodos_matricula(semestre)').order('id', { ascending: false }),
    );
    return rows.map((r) => new Curriculo(r));
  }

  async salvar() {
    if (!this.cursoId || !this.periodoId) throw new Error('Selecione o curso e o semestre.');
    const [row] = verificar(
      await supabase.from('curriculos').insert({ curso_id: this.cursoId, periodo_id: this.periodoId }).select(),
    );
    this.id = row.id;
    return this;
  }

  async excluir() {
    verificar(await supabase.from('curriculos').delete().eq('id', this.id));
  }
}
