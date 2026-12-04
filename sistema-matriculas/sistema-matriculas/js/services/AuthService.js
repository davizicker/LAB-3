import { supabase, verificar } from '../supabaseClient.js';
import { Aluno } from '../models/Aluno.js';
import { Professor } from '../models/Professor.js';
import { Secretaria } from '../models/Secretaria.js';

const MENSAGENS = {
  'Invalid login credentials': 'E-mail ou senha inválidos.',
  'Email not confirmed': 'E-mail ainda não confirmado. Verifique sua caixa de entrada.',
};

/** Resolve um caminho a partir da raiz do site (funciona em subpastas, ex.: GitHub Pages). */
export function urlDaRaiz(caminho) {
  return new URL(`../../${caminho}`, import.meta.url).href;
}

export class AuthService {
  static criarUsuario(perfil) {
    const dados = { ...perfil, curso_nome: perfil.cursos?.nome ?? null };
    switch (perfil.tipo) {
      case 'ALUNO': return new Aluno(dados);
      case 'PROFESSOR': return new Professor(dados);
      case 'SECRETARIA': return new Secretaria(dados);
      default: throw new Error('Tipo de usuário desconhecido.');
    }
  }

  static async login(email, senha) {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) throw new Error(MENSAGENS[error.message] ?? error.message);
    const usuario = await AuthService.usuarioAtual();
    if (!usuario) throw new Error('Perfil do usuário não encontrado.');
    return usuario;
  }

  static async logout() {
    await supabase.auth.signOut();
    window.location.href = urlDaRaiz('index.html');
  }

  static async usuarioAtual() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    const perfil = verificar(
      await supabase.from('profiles').select('*, cursos(nome)').eq('id', session.user.id).maybeSingle(),
    );
    return perfil ? AuthService.criarUsuario(perfil) : null;
  }

  /** Garante que só o tipo de usuário correto acesse a página. */
  static async protegerPagina(tipoEsperado) {
    const usuario = await AuthService.usuarioAtual().catch(() => null);
    if (!usuario) {
      window.location.replace(urlDaRaiz('index.html'));
      return null;
    }
    if (usuario.tipo !== tipoEsperado) {
      window.location.replace(urlDaRaiz(usuario.paginaInicial()));
      return null;
    }
    return usuario;
  }
}
