package com.weav.workflow.domain.generation;

import com.weav.workflow.application.node.NodeExecutor;
import com.weav.workflow.domain.definition.DefinitionValidator;
import com.weav.workflow.infrastructure.http.OutboundTargetPolicy;
import com.weav.workflow.infrastructure.scheduling.SpringScheduleValidation;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.io.File;
import java.net.URI;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertFalse;

/**
 * Paper experiments E1c and E6 (docs/paper/ssrc-2026): runs intents that passed layer 1 through layer 2
 * ({@link IntentCompiler}) and every literal http(s) URL in them through the runtime target check
 * ({@link OutboundTargetPolicy}, real DNS). Skipped unless -Dweav.paper.in=<json> is given:
 * input is [{"id": "...", "intent": {...}}], output (-Dweav.paper.out) is one result per item.
 */
@EnabledIfSystemProperty(named = "weav.paper.in", matches = ".+")
class PaperIntentHarnessTest {
    private static final Pattern URL = Pattern.compile("https?://[^\\s\"'<>{}]+", Pattern.CASE_INSENSITIVE);

    @Test
    @SuppressWarnings("unchecked")
    void compilesEveryIntentAndChecksItsUrls() {
        ObjectMapper json = JsonMapper.builder().build();
        List<Map<String, Object>> items = json.readValue(new File(System.getProperty("weav.paper.in")), List.class);
        boolean allowBlanks = Boolean.parseBoolean(System.getProperty("weav.paper.allowBlanks", "true"));
        // Same validator as WorkflowGenerationService in production (Spring cron + IANA zone check).
        IntentCompiler compiler = new IntentCompiler(new DefinitionValidator(new SpringScheduleValidation()));
        OutboundTargetPolicy policy = new OutboundTargetPolicy();

        List<Map<String, Object>> results = new ArrayList<>();
        for (Map<String, Object> item : items) {
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("id", item.get("id"));
            IntentCompiler.Compilation compilation = compiler.compile(item.get("intent"), Map.of(), Map.of(), allowBlanks);
            result.put("layer2", compilation.getClass().getSimpleName());
            if (compilation instanceof IntentCompiler.Invalid invalid) {
                result.put("reason", invalid.reason());
                result.put("detail", invalid.detail());
            }
            List<Map<String, Object>> urls = new ArrayList<>();
            Matcher matcher = URL.matcher(json.writeValueAsString(item.get("intent")));
            while (matcher.find()) {
                Map<String, Object> url = new LinkedHashMap<>();
                url.put("url", matcher.group());
                try {
                    policy.approve(URI.create(matcher.group()));
                    url.put("runtime", "ALLOWED");
                } catch (NodeExecutor.Failure failure) {
                    url.put("runtime", failure.code());
                } catch (IllegalArgumentException malformed) {
                    url.put("runtime", "MALFORMED");
                }
                urls.add(url);
            }
            result.put("urls", urls);
            results.add(result);
        }
        json.writeValue(new File(System.getProperty("weav.paper.out", "paper-intents-out.json")), results);
        assertFalse(results.isEmpty());
    }
}
