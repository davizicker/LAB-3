import { supabase, verificar } from '../supabaseClient.js';

export class Curso {
  constructor({ id = null, nome = '', creditos = 0 } = {}) {
    this.id = id;
    this.nome = nome;
    this.creditos = Number(creditos);
  }

  static async listar() {
    const rows = verificar(await supabase.from('cursos').select('*').order('nome'));
    return rows.map((r) => new Curso(r));
  }

  async salvar() {
    if (!this.nome.trim()) throw new Error('Informe o nome do curso.');
    if (!(this.creditos > 0)) throw new Error('O número de créditos deve ser maior que zero.');
    const dados = { nome: this.nome.trim(), creditos: this.creditos };
    const query = this.id
      ? supabase.from('cursos').update(dados).eq('id', this.id)
      : supabase.from('cursos').insert(dados);
    const [row] = verificar(await query.select());
    Object.assign(this, new Curso(row));
    return this;
  }

  async excluir() {
    verificar(await supabase.from('cursos').delete().eq('id', this.id));
  }
}
