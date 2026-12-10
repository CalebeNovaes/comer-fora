// Chamada ao Gemini via REST, com JSON estruturado e cache no Supabase.
// Se algo falhar, lança erro: quem chama decide o fallback.
import { createHash } from "crypto";
import { db } from "./supabase";

type AskArgs = {
  system: string;
  prompt: string;
  schema: object;      // responseSchema (tipos em MAIÚSCULAS: OBJECT, STRING, NUMBER, INTEGER)
  cacheScope: string;  // agrupa o cache por funcionalidade
};

export type AskResult<T> = { data: T; source: "ai" | "cache" };

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

async function call(body: object, model: string, key: string) {
  return fetch(`${BASE}/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
}

export async function askGemini<T>(args: AskArgs): Promise<AskResult<T>> {
  const model = process.env.GEMINI_MODEL;
  const key = process.env.GEMINI_API_KEY;
  if (!model || !key) throw new Error("GEMINI_MODEL ou GEMINI_API_KEY não configurados");

  // Mesma pergunta = mesma resposta guardada: poupa a cota diária.
  const cacheKey = createHash("sha256")
    .update(JSON.stringify([model, args.cacheScope, args.system, args.prompt]))
    .digest("hex");
  const supa = db();
  const hit = await supa.from("ai_cache").select("response").eq("cache_key", cacheKey).maybeSingle();
  if (hit.data) return { data: hit.data.response as T, source: "cache" };

  const generationConfig: Record<string, unknown> = {
    responseMimeType: "application/json",
    responseSchema: args.schema,
    thinkingConfig: { thinkingLevel: "low" }, // respostas mais rápidas na demo
  };
  const body = {
    systemInstruction: { parts: [{ text: args.system }] },
    contents: [{ role: "user", parts: [{ text: args.prompt }] }],
    generationConfig,
  };

  let res = await call(body, model, key);
  if (res.status === 400) {
    // alguns modelos não aceitam thinkingLevel: tenta de novo sem ele
    delete generationConfig.thinkingConfig;
    res = await call(body, model, key);
  }
  if (!res.ok) {
    throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }

  const json: any = await res.json();
  const parts: { text?: string; thought?: boolean }[] = json?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
  if (!text) throw new Error("Gemini devolveu resposta vazia");

  const data = JSON.parse(text) as T;
  await supa.from("ai_cache").upsert({ cache_key: cacheKey, response: data });
  return { data, source: "ai" };
}
