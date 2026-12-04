import { supabase, verificar } from '../supabaseClient.js';
import { Usuario } from './Usuario.js';
import { Disciplina } from './Disciplina.js';
import { Matricula } from './Matricula.js';
import { SistemaCobrancas } from '../services/SistemaCobrancas.js';

export class Aluno extends Usuario {
  static MAX_OBRIGATORIAS = 4;
  static MAX_OPTATIVAS = 2;

  paginaInicial() {
    return 'pages/aluno.html';
  }

  /** Todas as matrículas do aluno, com os dados da disciplina. */
  async listarMatriculas() {
    const rows = verificar(
      await supabase.from('matriculas').select('*').eq('aluno_id', this.id).order('created_at', { ascending: false }),
    );
    if (!rows.length) return [];
    const ids = [...new Set(rows.map((r) => r.disciplina_id))];
    const disciplinas = verificar(await supabase.from('vw_disciplinas').select('*').in('id', ids));
    const porId = new Map(disciplinas.map((d) => [d.id, new Disciplina(d)]));
    return rows.map((r) => new Matricula({ ...r, disciplina: porId.get(r.disciplina_id) }));
  }

  /** Quantidade de matrículas ativas por tipo em um semestre. */
  contarPorTipo(matriculas, periodoId) {
    const ativas = matriculas.filter((m) => m.estaAtiva() && m.disciplina?.periodoId === periodoId);
    return {
      [Matricula.TIPOS.OBRIGATORIA]: ativas.filter((m) => m.tipo === Matricula.TIPOS.OBRIGATORIA).length,
      [Matricula.TIPOS.OPTATIVA]: ativas.filter((m) => m.tipo === Matricula.TIPOS.OPTATIVA).length,
    };
  }

  /** Validação no cliente (as mesmas regras são garantidas no banco). */
  validarMatricula(disciplina, tipo, matriculas) {
    if (!disciplina.aceitaMatriculas()) {
      throw new Error(disciplina.estaLotada()
        ? `Inscrições encerradas: ${disciplina.nome} atingiu ${Disciplina.MAX_ALUNOS} alunos.`
        : `${disciplina.nome} não está aberta para matrículas.`);
    }
    if (matriculas.some((m) => m.estaAtiva() && m.disciplinaId === disciplina.id)) {
      throw new Error(`Você já está matriculado em ${disciplina.nome}.`);
    }
    const qtd = this.contarPorTipo(matriculas, disciplina.periodoId)[tipo];
    const limite = tipo === Matricula.TIPOS.OBRIGATORIA ? Aluno.MAX_OBRIGATORIAS : Aluno.MAX_OPTATIVAS;
    if (qtd >= limite) {
      throw new Error(`Limite atingido: no máximo ${limite} disciplinas ${tipo === Matricula.TIPOS.OBRIGATORIA ? 'obrigatórias' : 'optativas'} por semestre.`);
    }
  }

  async matricular(disciplina, tipo, matriculasAtuais = null) {
    this.validarMatricula(disciplina, tipo, matriculasAtuais ?? (await this.listarMatriculas()));
    const row = verificar(await supabase.rpc('matricular', { p_disciplina_id: disciplina.id, p_tipo: tipo }));
    await SistemaCobrancas.notificar(disciplina.periodoId);
    return new Matricula({ ...row, disciplina });
  }

  async cancelarMatricula(matricula) {
    const row = verificar(await supabase.rpc('cancelar_matricula', { p_matricula_id: matricula.id }));
    await SistemaCobrancas.notificar(matricula.disciplina.periodoId);
    return new Matricula({ ...row, disciplina: matricula.disciplina });
  }

  async listarCobrancas() {
    return SistemaCobrancas.listar({ alunoId: this.id });
  }
}
