import { supabase, verificar, criarClienteTemporario } from '../supabaseClient.js';
import { Usuario } from './Usuario.js';
import { Curriculo } from './Curriculo.js';
import { SistemaCobrancas } from '../services/SistemaCobrancas.js';

export class Secretaria extends Usuario {
  paginaInicial() {
    return 'pages/secretaria.html';
  }

  /** Lista perfis de usuários (opcionalmente filtrando por tipo). */
  async listarUsuarios(tipo = null) {
    let q = supabase.from('profiles').select('*, cursos(nome)').order('nome');
    if (tipo) q = q.eq('tipo', tipo);
    return verificar(await q).map((r) => ({ ...r, curso_nome: r.cursos?.nome ?? null }));
  }

  /**
   * Cadastra aluno, professor ou outro membro da secretaria.
   * O usuário é criado no Supabase Auth (senha) e o perfil é completado aqui.
   */
  async cadastrarUsuario({ nome, email, senha, tipo, matricula, cursoId }) {
    if (!nome?.trim() || !email?.trim()) throw new Error('Informe nome e e-mail.');
    if (!senha || senha.length < 6) throw new Error('A senha deve ter pelo menos 6 caracteres.');
    const temp = criarClienteTemporario();
    const { data, error } = await temp.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim() } },
    });
    if (error) throw new Error(error.message);
    if (!data.user || data.user.identities?.length === 0) throw new Error('Já existe um usuário com este e-mail.');
    await this.atualizarUsuario(data.user.id, { nome, tipo, matricula, cursoId });
    return data.user.id;
  }

  async atualizarUsuario(id, { nome, tipo, matricula, cursoId }) {
    if (!nome?.trim()) throw new Error('Informe o nome.');
    if (id === this.id && tipo !== 'SECRETARIA') throw new Error('Você não pode remover o seu próprio acesso de secretaria.');
    const dados = {
      nome: nome.trim(),
      tipo,
      matricula: matricula?.trim() || null,
      curso_id: tipo === 'ALUNO' ? cursoId || null : null,
    };
    verificar(await supabase.from('profiles').update(dados).eq('id', id));
  }

  /** Gera o currículo de um curso para um semestre. */
  async gerarCurriculo(cursoId, periodoId) {
    return new Curriculo({ curso_id: cursoId, periodo_id: periodoId }).salvar();
  }

  /** Fecha o período: disciplinas com < 3 alunos são canceladas, as demais ativadas. */
  async encerrarPeriodo(periodo) {
    return verificar(await supabase.rpc('encerrar_periodo', { p_periodo_id: periodo.id }));
  }

  async listarCobrancas() {
    return SistemaCobrancas.listar();
  }
}
