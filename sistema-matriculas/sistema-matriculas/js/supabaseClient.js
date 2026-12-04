import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Cliente sem sessão persistida. Usado pela secretaria para cadastrar
 * novos usuários (signUp) sem perder a própria sessão.
 */
export function criarClienteTemporario() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'sb-cadastro-temp' },
  });
}

/** Lança um Error com mensagem amigável se a resposta do Supabase tiver erro. */
export function verificar({ data, error }) {
  if (error) throw new Error(error.message || 'Erro ao comunicar com o servidor.');
  return data;
}
