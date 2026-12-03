# idea.md — Weav (PaperOrchestra raw material)

## Problem
Workflow automation platforms in the style of Zapier/n8n let non-programmers chain triggers and actions (Gmail, Google Sheets/Drive/Docs/Calendar, Telegram, HTTP, AI, OCR). Two open engineering problems when such a platform adds an LLM that drafts workflows from natural language and runs them for many workspaces:
1. **Generation safety.** LLM output is probabilistic. A drafted workflow can reference credentials, point an HTTP node at internal addresses (SSRF), contain cycles, unknown node types or wrong ports. The platform must never let the model create, publish or run anything by itself.
2. **Execution safety under failure.** A worker can crash or lose its lease mid-node. Re-running a read-only node is harmless; re-running "send email" or "append a Sheets row" duplicates side effects.
3. **Deployability.** A student team must run 6+ services, a broker, a DB and an OCR model on a small VM.

## System (from code, repo commit 2c86ffbb, 2026-11-10)
- Microservices: API Gateway (NestJS), Identity / Workspace / Workflow (Spring Boot, Java 25), AI service (NestJS, DeepSeek; BYOK providers), Notification (NestJS), OCR (FastAPI, PaddleOCR → ONNX). RabbitMQ (`weav.events`), one Neon PostgreSQL database per service, Valkey for short-lived keys, Cloudflare R2, Cloudflare Tunnel. Web (React 19 + Vite), Admin, Mobile (Expo).
- 27 node schemas: 6 triggers (manual, webhook, schedule, telegram, gmail, workflow_event), 11 actions (email, telegram/slack/teams/discord messages, google sheets/docs/drive/calendar, http.request, weav.workflow), 5 logic (data.set, condition, switch, format.text, format.datetime), 5 AI (ai.extract/classify/summarize/generate, ocr.extract).
- Business rules BR01–BR09; 28 use cases.

## Contribution 1: two-layer intent boundary for LLM generation
- LLM never emits a canonical `WorkflowDefinition`. It emits a `WorkflowIntent` {name, nodes[id,type,config,name?], edges[from,to,port?]} or `needs_input` (codes URL/SCHEDULE/TIMEZONE/VALUE, ≤10) or `unsupported` (codes, ≤5). No free text.
- Workflow sends `capabilities` = node catalog minus unavailable types minus `connectionId`. AI never sees connection ids or credentials.
- Layer 1 (ai-service, zod): types ∈ capabilities; config keys ⊆ capability fields; 2–20 nodes, 1–40 edges, id regex ^[a-z][a-z0-9_]{0,31}$ unique; name ≤120 cp; ports (condition true/false, switch case|default, else none); ≥1 trigger, ≤1 manual; acyclic (Kahn); per-node config ≤16 KiB, graph ≤256 KiB; URL-like strings must be http(s) and not loopback/private/link-local/internal names. Violations → AI_OUTPUT_INVALID. DeepSeek JSON mode, no tools, no retries.
- Layer 2 (workflow-service IntentCompiler): maps intent 1:1 to definition, rejects connectionId, binds the workspace's connection by node type, runs the same DefinitionValidator.validatePublish used for human-built workflows (types, config, required fields, ports, cycles, upstream-only references). Outcome: Ready | NeedsConnections | NeedsValues | Invalid. Deterministic layout x=100+300·depth, y=100+150·rank (identical intents → identical layout).
- allowBlanks ("build first, flag what is missing", Zapier style): missing required values/connections stay blank; every other issue still Invalid. Web auto-attaches a connection only when exactly one ACTIVE connection of the needed provider exists; steps that block publishing are red with a chip.
- Generation never persists, publishes or runs (BR08). Limits: prompt 4,000 cp, 5 generations/min per (user, workspace) per replica, AI admission 4/replica, 2/workspace, deadline 60 s; AI calls 50/workspace/day in demo.

## Contribution 2: side-effect-aware execution semantics
- Side-effect predicate S(type, config) from NodeSideEffects: http.request true unless method ∈ {GET,HEAD,OPTIONS}; email/telegram/slack/teams/discord true; google.sheets true unless read/lookup; google.drive true unless list/download; google.calendar true unless list; weav.workflow true unless status/list_failures; google.docs and unknown types true; logic/format/data/ai/ocr/triggers false.
- Recovery: node left RUNNING after crash/lease loss → WAITING (re-run) if ¬S, ≤3 attempts; → FAILED with OUTCOME_UNKNOWN (non-retryable) if S. At-least-once for read-only, at-most-once-or-unknown for side effects.
- Retry: only transient codes; must be safe: ¬S, or http.request (stable Idempotency-Key = executionId:nodeId), or requestNotSent (connect/DNS failure, connect timeout, 429). Max 3 attempts, backoff 1 s, 2 s ±50% jitter.
- Admission idempotency: manual/webhook `Idempotency-Key` header, (workflow_id, key) unique, request_hash SHA-256 of key-sorted JSON; same key + same body replays 202; different body → 422 IDEMPOTENCY_KEY_REUSED. Schedule: unique (trigger_id, scheduled_at). Publish of an unchanged draft is a no-op.
- Lease 60 s, heartbeat 15 s on its own timer thread, fenced commits; on lease loss cancel in-flight nodes within ~1 s.
- Transactional outboxes (execution jobs, notification events), RabbitMQ publisher confirms, retry + DLQ; Notification dedupes by event id.
- Webhook: secret shown once, SHA-256 verifier stored, generic 404 for every mismatch, per-endpoint limiter after secret check (120/min) then process ceiling (6000/min).

## Contribution 3: deployment on a small VM
Azure Standard_B2as_v2 (2 vCPU, 8 GiB), Docker Compose, 12 containers, GHCR images, pull-based deploy timer every 2 min, Cloudflare Tunnel (no inbound ports), Neon ap-southeast-1.

## Out of scope / honest limits
No training of models. No load test. OCR quality gate (CER ≤5% on ≥60 pages) still open. Limits are per replica.
