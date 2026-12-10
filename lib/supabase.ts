// Cliente do banco. Usar SOMENTE em código de servidor (rotas /api).
// A chave secreta nunca pode ir para o navegador.
import { createClient } from "@supabase/supabase-js";

export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("Variáveis SUPABASE_URL e SUPABASE_SECRET_KEY não configuradas");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
