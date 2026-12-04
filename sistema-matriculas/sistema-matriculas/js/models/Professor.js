import { Usuario } from './Usuario.js';
import { Disciplina } from './Disciplina.js';

export class Professor extends Usuario {
  paginaInicial() {
    return 'pages/professor.html';
  }

  async listarDisciplinas() {
    return Disciplina.listar({ professorId: this.id });
  }

  /** Alunos matriculados em uma disciplina do professor. */
  async listarAlunos(disciplina) {
    return disciplina.listarAlunos();
  }
}
