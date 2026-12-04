/** Classe base de todos os usuários do sistema. A senha é validada pelo Supabase Auth. */
export class Usuario {
  constructor({ id, nome, email, tipo, matricula = null, curso_id = null, curso_nome = null }) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.tipo = tipo;
    this.matricula = matricula;
    this.cursoId = curso_id;
    this.cursoNome = curso_nome;
  }

  /** Página inicial do usuário (sobrescrita nas subclasses). */
  paginaInicial() {
    throw new Error('paginaInicial() deve ser implementado pela subclasse.');
  }

  get primeiroNome() {
    return (this.nome || '').split(' ')[0];
  }
}
