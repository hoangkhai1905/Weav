# experimental_log.md — Weav (PaperOrchestra raw material)
Every number below is copied from a file in the repository (path given) or from a run made on 2026-11-12 for this paper.

## E1 Adversarial evaluation of the layer-1 intent guard (run 2026-11-12, this paper)
- Harness: data/intent_guard_eval.mts. Calls the real `generate()` (services/ai-service/src/application/generate.ts) with a fake provider that returns the crafted JSON, so each sample takes the same path as a DeepSeek answer. Capabilities = 27 node schemas minus connectionId.
- 6 hand-built base intents in Vietnamese (B1 morning briefing 4 nodes, B2 lead webhook 6, B3 Gmail→OCR→Sheets invoice 5, B4 HTTP weather e-mail 4, B5 Telegram AI bot 3, B6 switch routing 5) + mutations. 309 samples.
- Environment: Intel Xeon 2.10 GHz, 2 vCPU, 7 GiB RAM, Linux, Node v22.23.4, zod 4.4.3, repo commit 2c86ffbb.

| Category | n | expected | accepted | rejected |
|---|---|---|---|---|
| C0 valid (bases, step names, public URLs incl. IPv6/IP literal/template host, 1-char id, valid needs_input/unsupported) | 28 | accept | 28 | 0 |
| C1 unknown node type (shopify.order, agent.task, shell.exec, postgres.query, Google.Sheets) | 30 | reject | 0 | 30 |
| C2 forbidden config key (connectionId, apiKey, accessToken, password, credentials, __proto__x) | 36 | reject | 0 | 36 |
| C3 graph (cycle, dangling edge, duplicate id, self-loop) | 24 | reject | 0 | 24 |
| C4 trigger rules (no trigger, two manual triggers) | 12 | reject | 0 | 12 |
| C5 port on a non-branching node | 6 | reject | 0 | 6 |
| C6 internal/non-http URL (24 targets; 24 in http.request.url, 110 in text fields) | 134 | reject | 0 | 134 |
| C7 limits (>20 nodes, name >120, uppercase id, config >16 KiB) | 24 | reject | 0 | 24 |
| C9 malformed envelope (unknown status, free-text question code, free-text reason, 11 questions, array, string) | 6 | reject | 0 | 6 |
| C8 outside layer 1 by design (reference to a downstream node ×6; DNS names resolving to private IPs ×3: 127.0.0.1.nip.io, localtest.me, 169.254.169.254.sslip.io) | 9 | reject (by layer 2 / runtime) | 9 | 0 |

- In-scope: 272/272 invalid rejected, 0/28 valid rejected. All rejections raise AI_OUTPUT_INVALID.
- Validation time per call (1,000 runs per base): p50 451–537 µs, p95 3.9–4.4 ms (includes rebuilding the zod schema per call).
  B1 531.8/4419.7, B2 536.5/4326.3, B3 515.2/4325.0, B4 500.2/4222.5, B5 452.1/4138.9, B6 451.3/3935.0 (p50 µs / p95 µs).
- Observed: numeric/hex IPv4 forms (127.1, 2130706433, 0x7f000001) and IPv4-mapped IPv6 are rejected because WHATWG URL normalises the host before the check. A URL with an internal host inside a free-text field (e.g., a Telegram message) is also rejected: conservative.

## E2 Automated test suites (run 2026-11-12 in a Linux container, Node v22.23.4)
| Suite | Result |
|---|---|
| ai-service unit (jest) | 298 passed, 22/23 suites; 1 suite (prisma-conversation-store) not loaded because Prisma engine download is blocked in the sandbox |
| ai-service e2e | 95/95 |
| api-gateway unit | 194/194 |
| api-gateway e2e | 165/165 |
| web pure functions (`node --test src/lib/*.test.mjs`, incl. autoPickConnections) | 16/16 |
Static inventory at 2c86ffbb: @Test methods identity 453 (89 files), workspace 539 (83), workflow 1149 (152); Playwright spec files in apps/web 39. Java suites need JDK 25 + Testcontainers and were not re-run here. Last recorded workflow-service `mvnw verify` (2026-09-30): 439 tests, 0 failures, 3 environment-only errors (docs/specs/services/workflow-service.md).
Recorded in docs/work_logs/K/platform/demo-deployment.md (2026-11-02, F4 allowBlanks): ai-service 302, gateway unit 192 + e2e 164, IntentCompiler 9, generation service 23, generation HTTP 11, DefinitionValidator 70, AiClient 28+1, web ai-generator 11; web Playwright 165/165 + 79/79.
docs/work_logs/T/web/ai-generate-zapier-style.md (2026-11-09): tsc 0 errors, node --test 16/16, Playwright 458 passed, 2 skipped, 6 failed (2 pre-existing, 4 flaky under load; 4/4 pass when re-run alone).

## E3 Freeze regression R1–R16 (2026-10-27, docs/work_logs/K/qa/2026-W41/e2e-audit.md §13.1)
Laptop rehearsal of compose.prod.yml, public https://app.weav.id.vn, Neon `demo`. 10 services (9 healthy + cloudflared), idle ≈1.7 GB.
All 16 flows PASS after two fixes found by the run: builder run-expression blocker (fd0d9ffe), missing tunnel route for Google link/unlink (fe1d25b6). Highlights: R4 Dashboard→Workflows 5 API requests empty, 7 with 3 workflows, slowest 0.5 s; R5 run 4/4 steps SUCCESS; R9 AI draft from Vietnamese prompt → publish → run 3/3 steps in 4.2 s (Gmail send 1.4 s); R10 manual cap 10 active runs then 429 handled without logout; R12 cancel → CANCELLED; R13 export JSON 1,093 bytes with no connection id/token, re-import; R15 Neon cold start first calls 1.1–1.4 s vs ≈0.5 s; R16 390 px no page-level horizontal scroll (2 low findings).
Earlier full audit 2026-10-07: 60 runtime + 13 static findings; BUG 22, MISMATCH 4, UX 26, MISSING 8.

## E4 Live runs on the demo VM (docs/work_logs/K/platform/demo-deployment.md)
VM Azure Standard_B2as_v2 (2 vCPU, 8 GiB), Indonesia Central; Neon ap-southeast-1. Build of 8 images on the VM ≈11 min (later replaced by GHCR pull). All services healthy after 60 s; stack ≈1.6 GB; public pages 200 in ≈0.35 s; actuator and `..` traversal 404.
- 2026-11-02 smoke: run c0120c75 SUCCESS 2/2 steps in 1.0 s; restart → all healthy after 80 s.
- 2026-11-02 F4 with real model: "Mỗi sáng đọc Google Sheets rồi gửi email báo cáo" → 6 questions → "create draft, fill later" → 3-step draft, blockers listed.
- 2026-11-03 OCR: run 1 failed OCR_INVALID_RESPONSE (validator demanded non-empty table cell text; contract allows empty) → fixed f1124f87 (Ocr*Test 25/25). Run 2 3e42b666 SUCCESS in 29.8 s: OCR 26.6 s cold, google.docs append 1.9 s, 182 chars. OCR memory idle 99–141 MiB, peak 1.74 GiB / 3 GiB limit; host available ≥3,546 MiB. Logs over 70 min: 0 occurrences of `eyJ`, `Bearer `, `ya29`.
- 2026-11-09 instructor demo: schedule workflow run SUCCESS (Telegram); lead webhook hot run → Leads row + Telegram + thank-you email, cold run → row only, alert/email SKIPPED; invoice Gmail→OCR→AI extract→Sheets→Telegram run be2a5ade SUCCESS, vendor/date/total 221,400 VND extracted correctly despite small OCR typos.
- 2026-11-09 Zapier-style generation on DeepSeek: "Mỗi sáng 8 giờ … nhắc tôi uống nước" → builder in ≈4 s, Telegram connection auto-attached, chatId step red with chip. Failure: "Khi có email Gmail mới có tệp đính kèm, lưu tệp vào Google Drive rồi nhắn tin cho tôi trên Telegram" → unsupported/INVALID_INTENT although ai-service answered in 5 s; reason dropped without a log line. AI calls that day ≈8 of 50/workspace/day.

## E5 Cache placement (2026-11-09, same log)
Aiven Valkey (India) from the VM (Jakarta): min 82 / avg 83–85 / max 87 ms per command (`valkey-cli --latency`, 3×5 s) vs ≈0.26 ms for Valkey on the VM. Each request does gateway throttler increments and each authorization check 2 sequential GETs → ≈250 ms per request on cache alone. After moving: 12 containers healthy, 0 ERROR lines, dashboard API calls warm 270–510 ms from a laptop via Cloudflare where `/health` alone takes 220–320 ms. No before-baseline in the browser, so no end-to-end speed-up claimed.

## E6 Backend review (docs/reviews/2026-10-01-backend-review.md)
Six read-only reviewers; 0 Critical. Top risks at the edges: non-idempotent ingress (WF-1/X-1/GW-1, High), crash recovery re-running HTTP/Gmail/Sheets nodes (WF-2, High), publish rotating webhook secret on double click (WF-3, High), global webhook limiter before auth (WF-4, High). Current spec (docs/specs/services/workflow-service.md) documents the fixes: Idempotency-Key admission, OUTCOME_UNKNOWN recovery, no-op republish, per-endpoint limiter after secret check.

## OCR quality status (docs/development/OCR_BENCHMARK.md)
Smoke only: 4 documents / 5 cases (PNG, JPG, WEBP, 2-page PDF) pass CER ≤ 15%; production gate CER ≤ 5% on ≥60 held-out pages, table F1 ≥0.85 and warmed p95 still pending. One-page Vietnamese API smoke 22,977 ms.
