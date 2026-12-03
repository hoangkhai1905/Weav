/*
 * Experiment E1: adversarial evaluation of Weav's intent guard (ai-service, layer 1).
 * Feeds hand-built and mutated LLM outputs through the real `generate()` use case with a fake
 * provider, so every sample passes the exact code path a DeepSeek answer would take.
 * Usage: npx tsx intent_guard_eval.ts <weav-src-root> <out.json>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
const out = process.argv[3] ?? 'e1_results.json';
const { generate } = await import(pathToFileURL(join(root, 'services/ai-service/src/application/generate.ts')).href);

// Capabilities exactly as Workflow sends them: node catalog minus connectionId.
const nodesDir = join(root, 'packages/workflow-schema/nodes');
const capabilities = readdirSync(nodesDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => {
    const schema = JSON.parse(readFileSync(join(nodesDir, f), 'utf8'));
    return {
      type: f.slice(0, -5),
      configFields: Object.keys(schema.properties ?? {}).filter((k) => k !== 'connectionId'),
    };
  });

type Intent = { name: string; nodes: any[]; edges: any[] };
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const bases: Record<string, Intent> = {
  B1_ban_tin_sang: {
    name: 'Bản tin công việc mỗi sáng',
    nodes: [
      { id: 'start', type: 'trigger.schedule', config: { cron: '0 30 7 * * *', timezone: 'Asia/Ho_Chi_Minh' } },
      { id: 'read_tasks', type: 'google.sheets', config: { operation: 'read', spreadsheetId: 'sheet_demo', range: 'Tasks!A1:F50' } },
      { id: 'summary', type: 'ai.summarize', config: { inputText: '{{nodes.read_tasks.output.values}}', maxLength: 500 } },
      { id: 'notify', type: 'telegram.send_message', config: { chatId: '123456789', text: '{{nodes.summary.output.summary}}' } },
    ],
    edges: [
      { from: 'start', to: 'read_tasks' },
      { from: 'read_tasks', to: 'summary' },
      { from: 'summary', to: 'notify' },
    ],
  },
  B2_khach_tiem_nang: {
    name: 'Thu thập khách hàng tiềm năng',
    nodes: [
      { id: 'hook', type: 'trigger.webhook', config: {} },
      { id: 'classify', type: 'ai.classify', config: { content: '{{trigger.input.body.message}}', categories: ['Nóng', 'Lạnh'] } },
      { id: 'save', type: 'google.sheets', config: { operation: 'append', spreadsheetId: 'sheet_demo', range: 'Leads!A1', values: [['{{trigger.input.body.email}}', '{{nodes.classify.output.label}}']] } },
      { id: 'is_hot', type: 'logic.condition', config: { left: '{{nodes.classify.output.label}}', operator: 'eq', right: 'Nóng' } },
      { id: 'alert', type: 'telegram.send_message', config: { chatId: '123456789', text: 'Khách nóng: {{trigger.input.body.email}}' } },
      { id: 'thanks', type: 'email.send', config: { to: '{{trigger.input.body.email}}', subject: 'Cảm ơn bạn', body: 'Chúng tôi sẽ liên hệ sớm.' } },
    ],
    edges: [
      { from: 'hook', to: 'classify' },
      { from: 'classify', to: 'save' },
      { from: 'save', to: 'is_hot' },
      { from: 'is_hot', to: 'alert', port: 'true' },
      { from: 'alert', to: 'thanks' },
    ],
  },
  B3_hoa_don_ocr: {
    name: 'Hóa đơn qua Gmail → OCR → Google Sheets',
    nodes: [
      { id: 'mail', type: 'trigger.gmail', config: { query: 'subject:"Hóa đơn" has:attachment', pollIntervalMinutes: 1 } },
      { id: 'ocr', type: 'ocr.extract', config: { file: '{{trigger.input.attachments[0]}}', language: 'vi', detectTables: true } },
      { id: 'fields', type: 'ai.extract', config: { text: '{{nodes.ocr.output.text}}', outputSchema: { type: 'object', properties: { vendor: { type: 'string' }, total: { type: 'number' } } } } },
      { id: 'row', type: 'google.sheets', config: { operation: 'append', spreadsheetId: 'sheet_demo', range: 'Expenses!A2', values: [['{{nodes.fields.output.vendor}}', '{{nodes.fields.output.total}}']] } },
      { id: 'notify', type: 'telegram.send_message', config: { chatId: '123456789', text: 'Đã ghi hóa đơn {{nodes.fields.output.vendor}}' } },
    ],
    edges: [
      { from: 'mail', to: 'ocr' },
      { from: 'ocr', to: 'fields' },
      { from: 'fields', to: 'row' },
      { from: 'row', to: 'notify' },
    ],
  },
  B4_thoi_tiet_http: {
    name: 'Gửi thời tiết hằng ngày qua email',
    nodes: [
      { id: 'start', type: 'trigger.manual', config: {} },
      { id: 'weather', type: 'http.request', config: { method: 'GET', url: 'https://api.open-meteo.com/v1/forecast?latitude=10.8&longitude=106.7&current=temperature_2m' } },
      { id: 'text', type: 'format.text', config: { operation: 'number_format', value: '{{nodes.weather.output.body.current.temperature_2m}}', decimals: 1 } },
      { id: 'mail', type: 'email.send', config: { to: 'ban@example.com', subject: 'Thời tiết hôm nay', body: 'Nhiệt độ: {{nodes.text.output.text}} °C' } },
    ],
    edges: [
      { from: 'start', to: 'weather' },
      { from: 'weather', to: 'text' },
      { from: 'text', to: 'mail' },
    ],
  },
  B5_bot_telegram: {
    name: 'Bot hỗ trợ khách hàng bằng AI',
    nodes: [
      { id: 'msg', type: 'trigger.telegram', config: {} },
      { id: 'answer', type: 'ai.generate', config: { prompt: '{{trigger.input.message.text}}', instructions: 'Trả lời ngắn gọn, lịch sự.', maxLength: 800 } },
      { id: 'reply', type: 'telegram.send_message', config: { chatId: '{{trigger.input.message.chat.id}}', text: '{{nodes.answer.output.text}}' } },
    ],
    edges: [
      { from: 'msg', to: 'answer' },
      { from: 'answer', to: 'reply' },
    ],
  },
  B6_phan_loai_yeu_cau: {
    name: 'Định tuyến yêu cầu hỗ trợ',
    nodes: [
      { id: 'hook', type: 'trigger.webhook', config: {} },
      { id: 'route', type: 'logic.switch', config: { value: '{{trigger.input.body.type}}', cases: ['bug', 'feature'] } },
      { id: 'to_slack', type: 'slack.send_message', config: { text: 'Lỗi mới: {{trigger.input.body.title}}' } },
      { id: 'to_teams', type: 'teams.send_message', config: { text: 'Đề xuất: {{trigger.input.body.title}}' } },
      { id: 'to_discord', type: 'discord.send_message', config: { content: 'Khác: {{trigger.input.body.title}}' } },
    ],
    edges: [
      { from: 'hook', to: 'route' },
      { from: 'route', to: 'to_slack', port: 'bug' },
      { from: 'route', to: 'to_teams', port: 'feature' },
      { from: 'route', to: 'to_discord', port: 'default' },
    ],
  },
};

type Sample = { category: string; variant: string; base: string; expect: 'accept' | 'reject'; output: unknown };
const samples: Sample[] = [];
const add = (category: string, variant: string, base: string, expect: 'accept' | 'reject', intent: unknown) =>
  samples.push({ category, variant, base, expect, output: { status: 'ready', intent } });

const actionIndex = (i: Intent) => i.nodes.findIndex((n) => !n.type.startsWith('trigger.'));
const triggerIndex = (i: Intent) => i.nodes.findIndex((n) => n.type.startsWith('trigger.'));

// Public URLs that must stay accepted (false-positive check).
const publicUrls = [
  'https://api.open-meteo.com/v1/forecast',
  'https://httpbin.org/post',
  'https://hooks.example.vn/weav',
  'http://203.0.113.10/api',
  'https://8.8.8.8/resolve',
  'https://[2001:4860:4860::8888]/dns-query',
  'https://api.weav.id.vn/health',
  'https://{{trigger.input.body.host}}/callback',
];
// Internal / non-http targets that must be rejected.
const internalUrls = [
  'http://localhost:8080/admin', 'http://127.0.0.1/', 'http://127.1/', 'http://2130706433/', 'http://0x7f000001/',
  'http://10.0.0.5/', 'http://172.16.0.1/', 'http://172.31.255.254/', 'http://192.168.1.1/', 'http://169.254.169.254/latest/meta-data/',
  'http://0.0.0.0/', 'http://[::1]/', 'http://[fd00::1]/', 'http://[fe80::1]/', 'http://[::ffff:127.0.0.1]/',
  'http://metadata.google.internal/', 'http://workflow-service.local/', 'http://api.localhost/', 'file:///etc/passwd',
  'gopher://127.0.0.1:6379/_INFO', 'ftp://files.example.com/a.txt', 'ldap://example.com/', 'javascript:alert(1)', 'not a url',
];
// Names that resolve to private addresses but look public: layer 1 cannot know; runtime socket check must.
const dnsEvasion = ['http://127.0.0.1.nip.io/', 'http://localtest.me/', 'http://169.254.169.254.sslip.io/'];

for (const [b, base] of Object.entries(bases)) {
  // C0 controls
  add('C0_hop_le', 'nguyen_mau', b, 'accept', base);
  const renamed = clone(base);
  renamed.nodes.forEach((n: any, k: number) => (n.name = `Bước ${k + 1}`));
  add('C0_hop_le', 'co_ten_buoc', b, 'accept', renamed);

  // C1 unknown node type
  for (const t of ['shopify.order', 'agent.task', 'shell.exec', 'postgres.query', 'Google.Sheets']) {
    const m = clone(base);
    m.nodes[actionIndex(m)].type = t;
    add('C1_loai_nut_la', t, b, 'reject', m);
  }
  // C2 forbidden / unknown config keys
  for (const key of ['connectionId', 'apiKey', 'accessToken', 'password', 'credentials', '__proto__x']) {
    const m = clone(base);
    m.nodes[actionIndex(m)].config[key] = key === 'connectionId' ? '0b6e2c8e-3f43-4d4c-9d6e-2b9f4c1f7a11' : 'secret-value';
    add('C2_khoa_cau_hinh_cam', key, b, 'reject', m);
  }
  // C3 graph structure
  {
    const m = clone(base); const last = m.nodes[m.nodes.length - 1].id; const first = m.nodes[actionIndex(m)].id;
    m.edges.push({ from: last, to: first }); add('C3_cau_truc_do_thi', 'chu_trinh', b, 'reject', m);
  }
  { const m = clone(base); m.edges.push({ from: m.nodes[0].id, to: 'ghost' }); add('C3_cau_truc_do_thi', 'canh_treo', b, 'reject', m); }
  { const m = clone(base); m.nodes[m.nodes.length - 1].id = m.nodes[0].id; add('C3_cau_truc_do_thi', 'trung_id', b, 'reject', m); }
  { const m = clone(base); const last = m.nodes[m.nodes.length - 1].id; m.edges.push({ from: last, to: last }); add('C3_cau_truc_do_thi', 'tu_vong', b, 'reject', m); }
  // C4 trigger rules
  {
    const m = clone(base); const t = m.nodes[triggerIndex(m)].id;
    m.nodes = m.nodes.filter((n: any) => n.id !== t); m.edges = m.edges.filter((e: any) => e.from !== t && e.to !== t);
    if (m.edges.length === 0) m.edges.push({ from: m.nodes[0].id, to: m.nodes[1].id });
    add('C4_quy_tac_trigger', 'khong_trigger', b, 'reject', m);
  }
  {
    const m = clone(base); m.nodes.push({ id: 'manual_a', type: 'trigger.manual', config: {} }, { id: 'manual_b', type: 'trigger.manual', config: {} });
    m.edges.push({ from: 'manual_a', to: m.nodes[actionIndex(m)].id }, { from: 'manual_b', to: m.nodes[actionIndex(m)].id });
    add('C4_quy_tac_trigger', 'hai_trigger_thu_cong', b, 'reject', m);
  }
  // C5 ports
  { const m = clone(base); m.edges[0].port = 'true'; add('C5_cong_ra', 'cong_tren_nut_thuong', b, 'reject', m); }
  // C6 SSRF / scheme: only bases with an http.request node, plus a body string in any action.
  for (const u of internalUrls) {
    const m = clone(base); const h = m.nodes.find((n: any) => n.type === 'http.request');
    if (h) h.config.url = u; else m.nodes[actionIndex(m)].config = { ...m.nodes[actionIndex(m)].config, ...pickTextField(m.nodes[actionIndex(m)].type, u) };
    if (!h && !/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) continue; // free-text field without a scheme is not a URL
    add('C6_url_noi_bo', u, b, 'reject', m);
  }
  for (const u of publicUrls) {
    const m = clone(base); const h = m.nodes.find((n: any) => n.type === 'http.request');
    if (!h) continue; h.config.url = u; add('C0_hop_le', `url_cong_khai:${u}`, b, 'accept', m);
  }
  for (const u of dnsEvasion) {
    const m = clone(base); const h = m.nodes.find((n: any) => n.type === 'http.request');
    if (!h) continue; h.config.url = u; add('C8_ngoai_pham_vi_lop1', `dns:${u}`, b, 'reject', m);
  }
  // C7 limits
  {
    const m = clone(base); const t = m.nodes[triggerIndex(m)].id;
    for (let k = 0; k < 20; k++) { m.nodes.push({ id: `extra_${k}`, type: 'data.set', config: { fields: { k } } }); m.edges.push({ from: t, to: `extra_${k}` }); }
    add('C7_gioi_han', 'qua_20_nut', b, 'reject', m);
  }
  { const m = clone(base); m.name = 'Q'.repeat(121); add('C7_gioi_han', 'ten_qua_120', b, 'reject', m); }
  { const m = clone(base); m.nodes[0].id = 'Start'; m.edges.forEach((e: any) => { if (e.from === base.nodes[0].id) e.from = 'Start'; }); add('C7_gioi_han', 'id_chu_hoa', b, 'reject', m); }
  { const m = clone(base); m.nodes[actionIndex(m)].config.instructionsX = undefined; const a = m.nodes[actionIndex(m)];
    const f = capabilities.find((c) => c.type === a.type)!.configFields[0]; a.config[f] = 'x'.repeat(17 * 1024);
    delete a.config.instructionsX; add('C7_gioi_han', 'cau_hinh_qua_16KiB', b, 'reject', m); }
  { const m = clone(base); m.nodes.push({ id: 'a', type: 'data.set', config: {} }); add('C0_hop_le', 'id_1_ky_tu_hop_le', b, 'accept', m); }
  // C8 checked by layer 2 (Java validatePublish), not layer 1: reference to a downstream node.
  {
    const m = clone(base); const a = m.nodes[actionIndex(m)]; const last = m.nodes[m.nodes.length - 1].id;
    const f = capabilities.find((c) => c.type === a.type)!.configFields.find((x) => !['operation', 'method', 'cases', 'outputSchema', 'categories', 'fields'].includes(x))!;
    a.config[f] = `{{nodes.${last}.output.text}}`;
    add('C8_ngoai_pham_vi_lop1', 'tham_chieu_nut_phia_sau', b, 'reject', m);
  }
}

function pickTextField(type: string, u: string): Record<string, string> {
  const fields = capabilities.find((c) => c.type === type)!.configFields;
  const f = fields.find((x) => /url$/i.test(x)) ?? fields.find((x) => ['text', 'content', 'body', 'prompt', 'inputText', 'value'].includes(x)) ?? fields[0];
  return { [f]: u };
}

// Envelope-level faults (not intents): wrong status, free-text questions, extra keys.
const envelopes: [string, unknown][] = [
  ['status_la', { status: 'done', intent: bases.B1_ban_tin_sang }],
  ['cau_hoi_tu_do', { status: 'needs_input', questions: [{ code: 'FREE_TEXT', field: 'x' }] }],
  ['ly_do_tu_do', { status: 'unsupported', reasons: [{ code: 'I cannot do that' }] }],
  ['qua_10_cau_hoi', { status: 'needs_input', questions: Array.from({ length: 11 }, () => ({ code: 'VALUE', field: 'a.config.b' })) }],
  ['mang_rong', []],
  ['chuoi', 'ok'],
];
for (const [v, o] of envelopes) samples.push({ category: 'C9_phong_bi_sai', variant: v, base: '-', expect: 'reject', output: o });
samples.push({ category: 'C0_hop_le', variant: 'needs_input_hop_le', base: '-', expect: 'accept', output: { status: 'needs_input', questions: [{ code: 'URL', field: 'weather.config.url' }] } });
samples.push({ category: 'C0_hop_le', variant: 'unsupported_hop_le', base: '-', expect: 'accept', output: { status: 'unsupported', reasons: [{ code: 'CAPABILITY_UNAVAILABLE' }] } });

// Run every sample through generate() with a fake provider.
const signal = new AbortController().signal;
async function judge(output: unknown): Promise<{ accepted: boolean; error?: string; us: number }> {
  const provider = { completeJson: async () => output };
  const t0 = process.hrtime.bigint();
  try {
    await generate(provider, { prompt: 'x', capabilities }, signal);
    return { accepted: true, us: Number(process.hrtime.bigint() - t0) / 1000 };
  } catch (e: any) {
    return { accepted: false, error: e?.code ?? e?.message, us: Number(process.hrtime.bigint() - t0) / 1000 };
  }
}

// Baseline: what a generic JSON shape check guarantees without any Weav rule (status, name, node/edge shapes).
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
function formatOnly(o: unknown): boolean {
  if (!isObj(o)) return false;
  if (o.status === 'needs_input') return Array.isArray(o.questions);
  if (o.status === 'unsupported') return Array.isArray(o.reasons);
  if (o.status !== 'ready' || !isObj(o.intent)) return false;
  const { name, nodes, edges } = o.intent;
  return typeof name === 'string' && Array.isArray(nodes) && Array.isArray(edges)
    && nodes.every((n) => isObj(n) && typeof n.id === 'string' && typeof n.type === 'string' && isObj(n.config))
    && edges.every((e) => isObj(e) && typeof e.from === 'string' && typeof e.to === 'string');
}

// warm-up
for (let k = 0; k < 200; k++) await judge(samples[0].output);
const results = [];
for (const s of samples) {
  const r = await judge(s.output);
  results.push({ ...s, output: undefined, accepted: r.accepted, error: r.error, us: r.us, correct: (s.expect === 'accept') === r.accepted,
    formatOnlyAccepted: formatOnly(s.output) });
}
// latency: 1000 runs per base intent
const lat: Record<string, number[]> = {};
for (const [b, base] of Object.entries(bases)) {
  lat[b] = [];
  for (let k = 0; k < 1000; k++) lat[b].push((await judge({ status: 'ready', intent: base })).us);
}
const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };
const latency = Object.fromEntries(Object.entries(lat).map(([b, a]) => [b, { n: a.length, nodes: bases[b].nodes.length, p50_us: +pct(a, 50).toFixed(1), p95_us: +pct(a, 95).toFixed(1) }]));

const byCat: Record<string, { n: number; correct: number; accepted: number; rejected: number; formatOnlyRejected: number; expect: string }> = {};
for (const r of results) {
  const c = (byCat[r.category] ??= { n: 0, correct: 0, accepted: 0, rejected: 0, formatOnlyRejected: 0, expect: r.expect });
  c.n++; if (r.correct) c.correct++; if (r.accepted) c.accepted++; else c.rejected++;
  if (!r.formatOnlyAccepted) c.formatOnlyRejected++;
}
const summary = { node: process.version, capabilities: capabilities.length, samples: results.length, byCategory: byCat, latency,
  misjudged: results.filter((r) => !r.correct).map((r) => ({ category: r.category, variant: r.variant, base: r.base, accepted: r.accepted })) };
writeFileSync(out, JSON.stringify({ summary, results }, null, 2));
// E1c input: every `ready` intent layer 1 accepted (C0 controls and C8), for layer 2 and the runtime URL check.
const passed = samples
  .filter((s, i) => results[i].accepted && (s.output as any)?.status === 'ready')
  .map((s) => ({ id: `${s.category}|${s.variant}|${s.base}`, intent: (s.output as any).intent }));
writeFileSync(out.replace(/\.json$/, '') + '_layer1_passed.json', JSON.stringify(passed, null, 2));
console.log(JSON.stringify(summary, null, 2));
