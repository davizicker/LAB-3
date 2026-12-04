import { supabase, verificar } from '../supabaseClient.js';
import { Cobranca } from '../models/Cobranca.js';

/**
 * Integração com o Sistema de Cobranças (sistema externo).
 * Após a inscrição do aluno em um semestre, o Sistema de Matrículas o notifica
 * com a quantidade de disciplinas e o valor a ser cobrado (calculado no servidor).
 */
export class SistemaCobrancas {
  static async notificar(periodoId) {
    const row = verificar(await supabase.rpc('notificar_cobranca', { p_periodo_id: periodoId }));
    return new Cobranca(row);
  }

  static async listar({ alunoId } = {}) {
    let q = supabase
      .from('cobrancas')
      .select('*, periodos_matricula(semestre), aluno:profiles(nome, matricula)')
      .order('notificado_em', { ascending: false });
    if (alunoId) q = q.eq('aluno_id', alunoId);
    return verificar(await q).map((r) => new Cobranca(r));
  }
}
