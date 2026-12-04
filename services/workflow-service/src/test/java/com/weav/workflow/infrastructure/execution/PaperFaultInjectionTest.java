package com.weav.workflow.infrastructure.execution;

import com.sun.net.httpserver.HttpServer;
import com.weav.workflow.WorkflowPublicationTestConfiguration;
import com.weav.workflow.application.dto.CreateWorkflowCommand;
import com.weav.workflow.application.port.out.ExecutionAdmissionPort;
import com.weav.workflow.application.service.ExecutionAdmissionService;
import com.weav.workflow.application.service.WorkflowDraftService;
import com.weav.workflow.application.service.WorkflowPublicationService;
import com.weav.workflow.domain.definition.WorkflowDefinition;
import com.weav.workflow.domain.model.aggregate.workflow.Workflow;
import com.weav.workflow.infrastructure.messaging.ExecutionOutboxPublisher;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.rabbitmq.RabbitMQContainer;
import tools.jackson.databind.json.JsonMapper;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

/**
 * Paper experiment E7 (docs/paper/ssrc-2026): real process kill of the execution worker while an
 * http.request node is in flight. This JVM only prepares data (real PostgreSQL/RabbitMQ via Testcontainers);
 * each worker is a separate {@code java -jar} of the packaged service. The target is a local counting server
 * reached through a cloudflared quick tunnel, so the production outbound target check stays unchanged.
 * Per trial: worker A takes the run, the target sees the request and holds it, worker A is killed
 * (Process.destroyForcibly), worker B starts and recovers; the harness records the node outcome and how
 * many requests reached the target. Skipped unless -Dweav.paper.e7.jar=<service jar> is given.
 */
@EnabledIfSystemProperty(named = "weav.paper.e7.jar", matches = ".+")
@SpringBootTest(properties = {
        "weav.workflow.execution.recovery.initial-delay=3600000",
        "weav.workflow.execution.recovery.poll-interval=3600000",
        "spring.rabbitmq.publisher-confirm-type=correlated",
        "spring.rabbitmq.publisher-returns=true",
        "spring.rabbitmq.template.mandatory=true"
})
@Import(WorkflowPublicationTestConfiguration.class)
class PaperFaultInjectionTest {
    private static final UUID ACTOR_ID = UUID.fromString("20000000-0000-0000-0000-0000000000e7");
    private static final Set<String> RUN_CAPABILITIES = Set.of(
            "WORKSPACE_VIEW", "WORKFLOW_CREATE", "WORKFLOW_EDIT", "WORKFLOW_PUBLISH",
            "WORKFLOW_RUN", "WORKFLOW_MANAGE_STATE", "WORKFLOW_MONITOR");
    private static final Pattern TUNNEL = Pattern.compile("https://[a-z0-9-]+\\.trycloudflare\\.com");

    @Autowired private WorkflowDraftService draftService;
    @Autowired private WorkflowPublicationService publicationService;
    @Autowired private ExecutionAdmissionService admissionService;
    @Autowired private ExecutionOutboxPublisher publisher;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private PostgreSQLContainer postgres;
    @Autowired private RabbitMQContainer rabbit;
    @Autowired private WorkflowPublicationTestConfiguration.PublicationWorkspaceAccess workspaceAccess;

    /** Requests the target received, per trial path. */
    private final Map<String, List<Map<String, Object>>> seen = new ConcurrentHashMap<>();

    @Test
    void killTheWorkerMidCall() throws Exception {
        String jar = System.getProperty("weav.paper.e7.jar");
        int trials = Integer.getInteger("weav.paper.e7.trials", 5);
        File logs = new File(System.getProperty("weav.paper.e7.logs", "target/paper-e7"));
        logs.mkdirs();
        workspaceAccess.setCapabilities(RUN_CAPABILITIES);

        HttpServer target = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        target.setExecutor(Executors.newCachedThreadPool());
        target.createContext("/", exchange -> {
            String path = exchange.getRequestURI().getPath();
            byte[] ok = "{\"ok\":true}".getBytes(StandardCharsets.UTF_8);
            if (path.startsWith("/e7/")) {
                Map<String, Object> request = new LinkedHashMap<>();
                request.put("method", exchange.getRequestMethod());
                request.put("idempotencyKey", exchange.getRequestHeaders().getFirst("Idempotency-Key"));
                request.put("at", Instant.now().toString());
                List<Map<String, Object>> list = seen.computeIfAbsent(path, k -> new CopyOnWriteArrayList<>());
                list.add(request);
                if (list.size() == 1) {
                    // Hold the first request so the worker is killed while the call is in flight.
                    try { Thread.sleep(90_000); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
                }
            }
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, ok.length);
            exchange.getResponseBody().write(ok);
            exchange.close();
        });
        target.start();

        Process tunnel = new ProcessBuilder(System.getProperty("weav.paper.e7.cloudflared", "cloudflared"),
                "tunnel", "--no-autoupdate", "--url", "http://127.0.0.1:" + target.getAddress().getPort())
                .redirectErrorStream(true).start();
        AtomicReference<String> base = new AtomicReference<>();
        Thread reader = new Thread(() -> {
            try (BufferedReader lines = new BufferedReader(new InputStreamReader(tunnel.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = lines.readLine()) != null) {
                    Matcher m = TUNNEL.matcher(line);
                    if (base.get() == null && m.find()) base.set(m.group());
                }
            } catch (Exception ignored) {
            }
        });
        reader.setDaemon(true);
        reader.start();

        List<Map<String, Object>> results = new ArrayList<>();
        try {
            String url = awaitTunnel(base);
            for (int i = 1; i <= trials; i++) {
                for (String method : List.of("POST", "GET")) {
                    results.add(trial(jar, logs, url, method, i));
                }
            }
        } finally {
            tunnel.destroyForcibly();
            target.stop(0);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("leaseDuration", "PT20S");
        out.put("heartbeatInterval", "PT5S");
        out.put("trials", results);
        JsonMapper.builder().build().writeValue(new File(System.getProperty("weav.paper.out", "paper-e7-out.json")), out);
        assertFalse(results.isEmpty());
    }

    private Map<String, Object> trial(String jar, File logs, String base, String method, int i) throws Exception {
        String path = "/e7/" + method.toLowerCase() + "/" + i + "-" + UUID.randomUUID();
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("method", method);
        config.put("url", base + path);
        if (method.equals("POST")) config.put("body", Map.of("trial", i));
        WorkflowDefinition definition = new WorkflowDefinition("1.0", List.of(
                new WorkflowDefinition.Node("root", "trigger.manual", Map.of()),
                new WorkflowDefinition.Node("call", "http.request", config)),
                List.of(new WorkflowDefinition.Edge("root-call", "root", "call", null)), Map.of());
        UUID workspaceId = UUID.randomUUID();
        Workflow draft = draftService.create(new CreateWorkflowCommand(workspaceId, ACTOR_ID, "e7-" + method + "-" + i, null));
        draftService.save(workspaceId, draft.getId(), ACTOR_ID, "e7-" + method + "-" + i, null, definition, Map.of());
        publicationService.publish(workspaceId, draft.getId(), ACTOR_ID);
        ExecutionAdmissionPort.Admission admission = admissionService.manual(workspaceId, draft.getId(), ACTOR_ID,
                Map.of(), "e7-" + method + "-" + i, null);
        UUID executionId = admission.executionId();
        publisher.publishPending();

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("trial", i);
        row.put("method", method);
        row.put("executionId", executionId.toString());
        Instant start = Instant.now();
        Process a = worker(jar, logs, method + "-" + i + "-a");
        try {
            boolean reached = awaitRequest(path, Duration.ofSeconds(150));
            row.put("firstRequestSeconds", Duration.between(start, Instant.now()).toMillis() / 1000.0);
            row.put("nodeStatusBeforeKill", nodeField(executionId, "status"));
            if (!reached) {
                row.put("outcome", "TARGET_NOT_REACHED");
                return row;
            }
        } finally {
            a.destroyForcibly();
            a.waitFor();
        }
        Instant killed = Instant.now();
        Process b = worker(jar, logs, method + "-" + i + "-b");
        try {
            String status = awaitTerminal(executionId, Duration.ofSeconds(180));
            row.put("executionStatus", status);
            row.put("recoverySeconds", Duration.between(killed, Instant.now()).toMillis() / 1000.0);
        } finally {
            b.destroyForcibly();
            b.waitFor();
        }
        row.put("nodeStatus", nodeField(executionId, "status"));
        row.put("nodeErrorCode", jdbc.queryForObject(
                "select error ->> 'code' from workflow.node_executions where execution_id = ? and node_id = 'call'",
                String.class, executionId));
        row.put("nodeAttemptCount", nodeField(executionId, "attempt_count"));
        row.put("executionErrorCode", jdbc.queryForObject(
                "select error ->> 'code' from workflow.workflow_executions where id = ?", String.class, executionId));
        List<Map<String, Object>> requests = seen.getOrDefault(path, List.of());
        row.put("requestsAtTarget", requests.size());
        row.put("requests", requests);
        return row;
    }

    private Process worker(String jar, File logs, String name) throws Exception {
        String java = System.getProperty("java.home") + File.separator + "bin" + File.separator + "java";
        List<String> command = new ArrayList<>(List.of(java, "-Duser.timezone=UTC", "-jar", jar,
                "--server.port=0",
                "--spring.datasource.url=" + postgres.getJdbcUrl(),
                "--spring.datasource.username=" + postgres.getUsername(),
                "--spring.datasource.password=" + postgres.getPassword(),
                "--spring.rabbitmq.host=" + rabbit.getHost(),
                "--spring.rabbitmq.port=" + rabbit.getAmqpPort(),
                "--spring.rabbitmq.username=" + rabbit.getAdminUsername(),
                "--spring.rabbitmq.password=" + rabbit.getAdminPassword(),
                "--weav.jwt.access-secret=e7-only-" + UUID.randomUUID() + UUID.randomUUID(),
                "--weav.workflow.execution.worker.enabled=true",
                "--weav.workflow.execution.worker.owner=e7-" + name,
                "--weav.workflow.execution.worker.lease-duration=20s",
                "--weav.workflow.execution.worker.heartbeat-interval=5s",
                "--weav.workflow.execution.recovery.initial-delay=2s",
                "--weav.workflow.execution.recovery.poll-interval=3s",
                "--weav.workflow.schedule.scanner.enabled=false",
                "--weav.workflow.gmail.poller.enabled=false",
                "--weav.workflow.notification-outbox.publisher-enabled=false"));
        return new ProcessBuilder(command).redirectErrorStream(true)
                .redirectOutput(new File(logs, "worker-" + name + ".log")).start();
    }

    private String awaitTunnel(AtomicReference<String> base) throws Exception {
        Instant deadline = Instant.now().plusSeconds(120);
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        while (Instant.now().isBefore(deadline)) {
            String url = base.get();
            if (url != null) {
                try {
                    HttpResponse<String> response = client.send(HttpRequest.newBuilder(URI.create(url + "/health"))
                            .timeout(Duration.ofSeconds(10)).GET().build(), HttpResponse.BodyHandlers.ofString());
                    if (response.statusCode() == 200) return url;
                } catch (Exception ignored) {
                }
            }
            Thread.sleep(2_000);
        }
        assertNotNull(base.get(), "cloudflared printed no quick-tunnel URL");
        throw new IllegalStateException("quick tunnel never answered");
    }

    private boolean awaitRequest(String path, Duration timeout) throws InterruptedException {
        Instant deadline = Instant.now().plus(timeout);
        while (Instant.now().isBefore(deadline)) {
            if (!seen.getOrDefault(path, List.of()).isEmpty()) return true;
            Thread.sleep(200);
        }
        return false;
    }

    private String awaitTerminal(UUID executionId, Duration timeout) throws InterruptedException {
        Instant deadline = Instant.now().plus(timeout);
        String status = null;
        while (Instant.now().isBefore(deadline)) {
            status = jdbc.queryForObject("select status from workflow.workflow_executions where id = ?", String.class, executionId);
            if (Set.of("SUCCESS", "FAILED", "CANCELLED").contains(status)) return status;
            Thread.sleep(1_000);
        }
        return "TIMEOUT:" + status;
    }

    private Object nodeField(UUID executionId, String column) {
        List<Object> values = jdbc.queryForList("select " + column + " from workflow.node_executions "
                + "where execution_id = ? and node_id = 'call'", Object.class, executionId);
        return values.isEmpty() ? null : values.get(0);
    }
}
