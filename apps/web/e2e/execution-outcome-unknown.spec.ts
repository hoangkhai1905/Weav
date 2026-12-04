import { expect, test, type Route } from "@playwright/test";

// A POST step whose worker died mid-call ends FAILED/OUTCOME_UNKNOWN. The run page must say the result is not
// known and to check the destination before running again, and offer no fix button. Needs VITE_API_MODE=http.
const WS = "00000000-0000-4000-8000-000000000001";
const USER = "10000000-0000-4000-8000-000000000001";
const WF = "30000000-0000-4000-8000-000000000001";
const RUN = "40000000-0000-4000-8000-000000000001";
const T0 = "2026-12-04T10:00:00Z";
const T1 = "2026-12-04T10:00:44Z";

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

const workflow = {
  workflowId: WF,
  name: "Gửi đơn hàng",
  status: "PUBLISHED",
  currentVersionId: "50000000-0000-4000-8000-000000000001",
  createdAt: T0,
  updatedAt: T0,
  publishedAt: T0,
  definition: {
    schemaVersion: "1.0",
    nodes: [
      { id: "manual", type: "trigger.manual", config: {} },
      { id: "call", type: "http.request", config: { method: "POST" } },
    ],
    edges: [{ id: "e1", source: "manual", target: "call" }],
    variables: {},
  },
  editorState: { nodes: { manual: { name: "Chạy thủ công", position: { x: 0, y: 0 } }, call: { name: "Gửi đơn", position: { x: 0, y: 0 } } } },
};

const unknown = JSON.stringify({ code: "OUTCOME_UNKNOWN", message: "The worker stopped while the request was in flight." });
const detail = {
  executionId: RUN,
  workflowId: WF,
  workflowVersionId: workflow.currentVersionId,
  status: "FAILED",
  triggerType: "MANUAL",
  createdAt: T0,
  startedAt: T0,
  finishedAt: T1,
  error: unknown,
  nodes: [
    { nodeExecutionId: "60000000-0000-4000-8000-000000000001", nodeId: "manual", nodeType: "trigger.manual", status: "SUCCESS", attemptCount: 1, startedAt: T0, finishedAt: T0, output: { ok: true }, error: null, attempts: [] },
    { nodeExecutionId: "60000000-0000-4000-8000-000000000002", nodeId: "call", nodeType: "http.request", status: "FAILED", attemptCount: 1, startedAt: T0, finishedAt: T1, output: null, error: unknown, attempts: [] },
  ],
  logs: { items: [], page: 0, size: 100, totalElements: 0, hasNext: false },
};

test("a step with an unknown outcome tells the user to check the destination first", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") problems.push(message.text()); });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem("weav_token", "outcome-unknown-token");
    localStorage.setItem("weav_lang_v1", "VI");
  });
  await page.route("**/api/auth/me", (route) => json(route, {
    id: USER, email: "owner@example.test", displayName: "Workspace Owner", avatarUrl: null, systemRole: "USER",
    status: "ACTIVE", createdAt: T0, updatedAt: T0, emailVerifiedAt: null,
  }));
  await page.route("**/api/v2/notifications/unread-count", (route) => json(route, { count: 0 }));
  await page.route("**/api/v1/workspaces**", (route) => {
    const { pathname } = new URL(route.request().url());
    const base = `/api/v1/workspaces/${WS}`;
    const workspace = { id: WS, name: "Alpha", createdBy: USER, createdAt: T0, updatedAt: T0 };
    if (pathname === "/api/v1/workspaces") return json(route, { items: [workspace], page: 0, size: 20, totalElements: 1, totalPages: 1 });
    if (pathname === base) return json(route, workspace);
    if (pathname === `${base}/members`) return json(route, { items: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
    if (pathname === `${base}/workflows/${WF}`) return json(route, workflow);
    if (pathname === `${base}/workflows/${WF}/executions`) {
      return json(route, { items: [{ ...detail, nodes: undefined, logs: undefined }], page: 0, size: 100, totalElements: 1, totalPages: 1 });
    }
    if (pathname === `${base}/workflows/${WF}/executions/${RUN}`) return json(route, detail);
    return json(route, { error: { code: "NOT_FOUND", message: "Not found" } }, 404);
  });

  await page.goto(`/workflows/${WF}/executions?run=${RUN}`);

  const message = page.getByTestId("step-error-message");
  await expect(message).toContainText("chưa rõ bước đã chạy xong hay chưa");
  await expect(message).toContainText("Hãy kiểm tra ở dịch vụ đích");
  await expect(message).not.toContainText("OUTCOME_UNKNOWN");
  const failure = page.getByRole("alert").filter({ has: message });
  await expect(failure.getByRole("button", { name: /Kết nối lại|Mở quy trình/ })).toHaveCount(0);
  expect(problems).toEqual([]);
});
