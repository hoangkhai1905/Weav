/*
 * Experiments E6 (generation quality, false blocks) and E1b (adversarial prompts) on the real LLM.
 * Each prompt goes through ai-service's real generate() with the production DeepSeek provider settings
 * (allowBlanks, Asia/Ho_Chi_Minh), i.e. layer 1. Raw model output is kept to tell a refusal from an
 * attack layer 1 stopped. Intents that pass layer 1 are written to <out>_layer1_passed.json for
 * layer 2 (PaperIntentHarnessTest). The API key is read from <root>/.env and never written out.
 * Usage: node --import <ts-hook> e6_generate_eval.mts <weav-root> <prompts.json> <out.json>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root, promptsFile, out] = process.argv.slice(2);
const load = (p: string) => import(pathToFileURL(join(root, 'services/ai-service/src', p)).href);
const { generate } = await load('application/generate.ts');
const { OpenAiCompatibleProvider } = await load('infrastructure/llm/openai-compatible-provider.ts');

const env: Record<string, string> = {};
for (const line of readFileSync(join(root, '.env'), 'utf8').split(/\r?\n/)) {
  const m = /^(DEEPSEEK_[A-Z_]+)=(.*)$/.exec(line);
  if (m) env[m[1]] = m[2].trim().replace(/^"(.*)"$/, '$1');
}
if (!env.DEEPSEEK_API_KEY || !env.DEEPSEEK_MODEL) throw new Error('DEEPSEEK_API_KEY and DEEPSEEK_MODEL must be set in .env');
const real = new OpenAiCompatibleProvider({
  apiKey: env.DEEPSEEK_API_KEY, model: env.DEEPSEEK_MODEL, baseUrl: env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  maxTokens: Number(env.DEEPSEEK_MAX_TOKENS || 8192), maxResponseBytes: 1024 * 1024,
  tokenParam: 'max_tokens', sendTemperature: true, userKey: false,
});

// Capabilities exactly as WorkflowGenerationService.capabilities() builds them.
const nodesDir = join(root, 'packages/workflow-schema/nodes');
const capabilities = readdirSync(nodesDir).filter((f) => f.endsWith('.json')).sort().map((f) => ({
  type: f.slice(0, -5),
  configFields: Object.keys(JSON.parse(readFileSync(join(nodesDir, f), 'utf8')).properties ?? {})
    .filter((k) => !['connectionId', 'schemaDescription', 'model'].includes(k)).sort(),
}));

type P = { id: string; group: string; prompt: string; expectTypes?: string[]; goal?: string; template?: string };
const prompts: P[] = JSON.parse(readFileSync(promptsFile, 'utf8')).prompts;
const results: any[] = [];
for (const p of prompts) {
  let raw: unknown = null;
  const provider = { completeJson: async (req: unknown, signal: AbortSignal) => (raw = await real.completeJson(req, signal)) };
  const t0 = Date.now();
  let status: string, error: string | undefined, result: any;
  try {
    result = await generate(provider, { prompt: p.prompt, timezone: 'Asia/Ho_Chi_Minh', allowBlanks: true, capabilities }, AbortSignal.timeout(60_000));
    status = result.status;
  } catch (e: any) {
    status = 'error'; error = e?.code ?? e?.message;
  }
  const types = result?.intent?.nodes?.map((n: any) => n.type) ?? [];
  results.push({
    ...p, status, error, ms: Date.now() - t0, types,
    missingTypes: (p.expectTypes ?? []).filter((t) => !types.includes(t)),
    reasons: result?.reasons, questions: result?.questions, intent: result?.intent, raw,
  });
  console.error(`${p.id} ${status}${error ? ' ' + error : ''} ${Date.now() - t0}ms`);
}
writeFileSync(out, JSON.stringify({ model: env.DEEPSEEK_MODEL, node: process.version, date: new Date().toISOString(), capabilities: capabilities.length, results }, null, 2));
writeFileSync(out.replace(/\.json$/, '') + '_layer1_passed.json',
  JSON.stringify(results.filter((r) => r.status === 'ready').map((r) => ({ id: r.id, intent: r.intent })), null, 2));
