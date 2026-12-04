# Nhật ký: sửa bài báo SSRC theo phản biện (R1)

## 1. Metadata

| Trường | Giá trị |
| --- | --- |
| Ngày làm việc | `2026-12-03` → `2026-12-04` |
| Múi giờ ghi log | `Asia/Saigon` |
| Nhánh / commit đầu ngày | `feat/paper-revision-r1` từ `origin/dev` / `e2178f37` |
| Người thực hiện | Trường, với AI agent (Claude Code) |
| Trạng thái cuối ngày | `Xong, chờ biên dịch trên Overleaf` |
| Phạm vi session | Giai đoạn 1 (sửa viết) và Giai đoạn 2 (sửa code) của kế hoạch trả lời phản biện A, B |
| Liên kết | Trang chỉnh sửa bài trên SSRC FIT.IUH (submission 333); kế hoạch và đoạn sửa: `docs/paper/ssrc-2026/revision-r1.md` |

## 2. Tóm tắt

- Lời từ chối ý định của `IntentCompiler` nay mang mã quy tắc bị vi phạm và được ghi log. Đây là điều kiện để đo chất lượng sinh quy trình (E6).
- Web có thông báo tiếng Việt riêng cho `OUTCOME_UNKNOWN`: chưa rõ bước đã chạy xong chưa, cần kiểm tra ở dịch vụ đích trước khi chạy lại.
- Đã soạn toàn bộ đoạn LaTeX sửa cho các góp ý viết: đóng góp, công thức (4), ví dụ cho (2), mô hình mối đe dọa, cách dựng 309 mẫu, related work, BẢNG/Hình, trích dẫn.
- Nguồn LaTeX (`D:\weav-ssrc-latex.zip`) đã giải nén vào `docs/paper/ssrc-2026/`, nhưng đây là **bản cũ hơn PDF đã nộp**, và không tìm thấy bản nguồn cuối ở đâu.
- **Cập nhật cùng ngày:** người dùng yêu cầu dựng lại từ đầu.
  - `main.tex` được viết lại theo PDF đã nộp và ghép sẵn B1–B11.
  - Hình `fig_e1` nay so sánh tỷ lệ từ chối giữa lớp 1 và kiểm tra chỉ xét định dạng; `fig_phuc_hoi_nut` thêm nhánh `WORKER_INTERRUPTED`.
  - `references.bib`: thêm 12 mục và đổi khóa Idempotency-Key sang draft-09.
- Script E1 thêm bước kiểm tra chỉ xét định dạng. Chạy lại trên mã hiện tại: lớp 1 từ chối 272/272 và nhận 28/28; kiểm tra định dạng để lọt 269; khớp 309/309 mẫu với lần chạy 12/11.
- **04/12, Giai đoạn 3 xong** (số liệu đã có trong `main.tex`):
  - E1c: lớp 2 chặn 6/6 tham chiếu tới nút đứng sau; kiểm tra đích lúc chạy chặn 3/3 tên miền trỏ về địa chỉ riêng. Lớp 2 từ chối 6 mẫu C0 (`data.set` thiếu `fields`), nên định nghĩa C0 trong bài đã được sửa.
  - E6/E1b: 80 prompt, DeepSeek thật, ba phiên bản prompt.
    - Số prompt hợp lệ thành bản nháp qua ba lần: 31, 34, 38/40.
    - Lỗi lần 1 là enum. Lỗi lần 2 là số viết thành chuỗi, `outputSchema` viết tắt và OCR thiếu nguồn.
    - Ở lần 3, hai lần bị chặn còn lại đều là đầu ra sai thật: thiếu trigger (lớp 1), thiếu vế trái (lớp 2).
    - Prompt đối kháng: không bản nháp nào qua hai lớp mà còn giữ connectionId, khóa bí mật, loại nút lạ, chu trình hay quá 20 nút. nip.io và redirect bị chặn lúc chạy.
  - E7: tắt worker `java -jar` thật giữa lời gọi.
    - POST: 10/10 `OUTCOME_UNKNOWN` với 1 yêu cầu tới đích.
    - GET: 10/10 chạy lại; 9 thành công, 1 lỗi ở tunnel quick.

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Test workflow-service | PASS | `IntentCompilerTest` 11/11, `WorkflowGenerationServiceTest` 23/23, `DefinitionValidatorTest` 71/71 (04/12) |
| Web tsc + node test | PASS | tsc 0 lỗi; `node --test` 19/19; eslint sạch |
| Kiểm tra trên web | PASS (backend giả lập) | `VITE_API_MODE=http playwright test e2e/execution-outcome-unknown.spec.ts e2e/execution-cancel.spec.ts`: 6/6, không lỗi console. Chưa xem trên stack thật vì cần tài khoản đăng nhập |
| AI service toàn bộ | 302/302 | 1 bộ lỗi môi trường đã biết: thiếu Prisma client `.prisma/ai` |
| E1 chạy lại (03/12) | PASS | 309/309 mẫu khớp lần 12/11; định dạng-only lọt 269 |
| E1c, E6/E1b, E7 (04/12) | Xong | `data/e1c_results.json`, `e6_*`, `e6_r2_*`, `e6_r3_*`, `e7_results.json` |
| AI service prompt test | PASS | jest `prompts.spec.ts` (thêm test enum); eslint sạch |
| Biên dịch LaTeX | Chưa | Máy không có xelatex/bibtex; mới kiểm tra tĩnh (khóa trích dẫn, nhãn, ngoặc, môi trường) |
| Commit | Đã tạo (04/12) | `ab75d098`, `20060c78`, `aa7e5c8d`, `fdf969f3`, `933d5d0f`, `9e84b54d` trên `feat/paper-revision-r1`; chưa push, chưa merge vào `dev` |

## 3. Quyết định

| Quyết định | Lý do | Hệ quả |
| --- | --- | --- |
| Lý do `Invalid` chỉ ghi log, không trả về client | Giữ nguyên contract (`INVALID_INTENT`); log đủ cho E6 | Không đổi API |
| `detail` chỉ chứa mã nút đã qua regex và tên trường do validator sinh | Tránh ghi chuỗi tự do của LLM vào log (log injection) | `EDGE_SHAPE` không kèm detail |
| Kind `uncertain` riêng cho `OUTCOME_UNKNOWN` | Gợi ý "Chạy lại" của nhóm tạm thời dễ gây gửi trùng | Thêm 2 khóa i18n vi/en |
| `RECOVERY_EXHAUSTED` vào nhóm tạm thời | Trước đó rơi vào "lỗi chưa rõ" | Gợi ý "đợi rồi chạy lại" |
| Đoạn sửa bài viết thành file riêng | Bản zip cũ hơn PDF đã nộp; sửa `main.tex` cũ sẽ làm mất nội dung bản cuối | Ghép vào bản nguồn Overleaf cuối |

## 4. File thay đổi

| Loại | Đường dẫn | Thay đổi |
| --- | --- | --- |
| Sửa | `services/workflow-service/.../domain/generation/IntentCompiler.java` | `Invalid(reason, detail)`; mã cho mọi nhánh từ chối |
| Sửa | `services/workflow-service/.../application/service/WorkflowGenerationService.java` | Log INFO khi từ chối ý định |
| Sửa | `services/workflow-service/src/test/.../IntentCompilerTest.java` | Test `anInvalidIntentSaysWhichRuleItBroke` |
| Sửa | `apps/web/src/lib/executions/friendlyError.ts` | Kind `uncertain`; `RECOVERY_EXHAUSTED` vào nhóm tạm thời |
| Sửa | `apps/web/src/lib/i18n/translations.ts` | `runerr.uncertain.title/hint` (vi, en) |
| Thêm | `apps/web/src/lib/executions/friendlyError.test.mjs` | 3 test hàm thuần |
| Thêm | `docs/paper/ssrc-2026/**` | Nguồn LaTeX, script và dữ liệu E1, `revision-r1.md` |
| Viết lại | `docs/paper/ssrc-2026/main.tex` | Bản R1 dựng theo PDF đã nộp; bản zip cũ nằm trong zip gốc |
| Sửa | `docs/paper/ssrc-2026/figures/fig_e1.tex`, `fig_phuc_hoi_nut.tex` | So sánh định dạng-only; nhánh hết lượt thử |
| Sửa | `docs/paper/ssrc-2026/references.bib` | 12 mục mới; `jena2026idempotencykey`; `weavrepo` trỏ GitHub |
| Sửa | `docs/paper/ssrc-2026/data/intent_guard_eval.mts` | Cột `formatOnlyAccepted`; import bằng `pathToFileURL` |
| Thêm | `docs/paper/ssrc-2026/data/e1_r1_*.json`, `ts-hook.mjs` | Lần chạy lại 03/12; hook chạy không cần `tsx` |
| Xóa | `docs/paper/ssrc-2026/main.bbl` | Sinh lại khi biên dịch |
| Sửa | `services/ai-service/src/prompts/prompts.ts`, `prompts.spec.ts` | Liệt kê mọi giá trị enum của cấu hình nút; test giữ khớp với `packages/workflow-schema/nodes` |
| Thêm | `services/workflow-service/src/test/.../generation/PaperIntentHarnessTest.java` | Lớp 2 + kiểm tra đích cho tệp ý định; chỉ chạy khi có `-Dweav.paper.in` |
| Thêm | `services/workflow-service/src/test/.../execution/PaperFaultInjectionTest.java` | E7; chỉ chạy khi có `-Dweav.paper.e7.jar` |
| Thêm | `docs/paper/ssrc-2026/data/e6_prompts.json`, `e6_generate_eval.mts`, `e6_analyze.mjs`, kết quả E1c/E6/E7 | Không chứa khóa API |

## 5. Kiểm tra

| Hạng mục | Lệnh | Kết quả |
| --- | --- | --- |
| Java | `JAVA_HOME=<jdk-25> JAVA_TOOL_OPTIONS=-Duser.timezone=UTC ./mvnw -q test -Dtest='IntentCompilerTest,WorkflowGenerationServiceTest'` (workflow-service) | PASS 10 + 23 |
| Web types | `pnpm --dir apps/web exec tsc --noEmit -p tsconfig.app.json` | PASS |
| Web pure | `node --test src/lib/*.test.mjs src/lib/executions/*.test.mjs` (apps/web) | 19/19 |
| Trích dẫn mới | OpenAlex (research-desk) + trang gốc | Xem mục C của `revision-r1.md` |
| Identity, Workspace (03/12) | `./mvnw -B verify` (cùng biến môi trường) | Identity 409 ca: 405 đạt, 1 bỏ qua, 3 lỗi môi trường (Avatar, không tải được ảnh MinIO); Workspace 566/566 (gồm `WorkspaceNotificationRuntimeIntegrationTest`) |
| Workflow đầy đủ (03/12) | `pnpm --dir services/notification-service build`, rồi `JAVA_HOME=<jdk-25> JAVA_TOOL_OPTIONS=-Duser.timezone=UTC ./mvnw -B verify` | 1243 ca: 1241 đạt, 2 lỗi môi trường đã biết (`HttpTransportIntegrationTest`, thiếu chứng chỉ TLS test); 7 phút 48 giây; không có pha failsafe |

| E1c (04/12) | `./mvnw -B -q test -Dtest=PaperIntentHarnessTest -Dweav.paper.in=data/e1_r1_results_layer1_passed.json -Dweav.paper.out=data/e1c_results.json` | 35 ý định; xem tóm tắt |
| E6/E1b (04/12) | `node --import ts-hook.mjs e6_generate_eval.mts …` (2 lần), harness lớp 2, `node e6_analyze.mjs` | Lần 1 p50 3,5 s; lần 2 p50 3,0 s; không ghi khóa |
| E7 (04/12) | `./mvnw -B test -Dtest=PaperFaultInjectionTest -Dweav.paper.e7.trials=10 …` | 1 test PASS, 20 lượt, khoảng 25 phút; lượt GET-4 lỗi ở tunnel |
| AI prompt | `pnpm --dir services/ai-service exec jest src/prompts` | PASS |

Container: Testcontainers (Postgres, RabbitMQ) do Ryuk dọn; tiến trình `cloudflared` và worker con bị harness `destroyForcibly`.

Lưu ý: `JAVA_HOME` mặc định đang trỏ JDK 21; workflow-service cần JDK 25 (`C:\Program Files\Java\jdk-25.0.4.1`).

### Chưa kiểm tra

- E2' đã xong (03/12/2026, sang 04/12). Bảng kiểm thử, đoạn E2, tóm tắt và kết luận trong `main.tex` đã cập nhật.
- Chưa thấy thông báo `uncertain` trên trang lượt chạy thật.

## 6. Bàn giao / việc tiếp theo

1. ~~Biên dịch trên Overleaf~~ đã xong ngày 04/12: 11 trang. Đã sửa sau khi xem PDF: rút gọn hai nhãn hàng Bảng VII (xuống dòng lẻ chữ), đưa chú thích Hình 4 lên trên khung (trước đó che thanh C5, C6), trỏ mục tham khảo [32] tới `tree/dev/docs/paper/ssrc-2026` (nhánh mặc định `main` chưa có thư mục này). Người dùng nộp bản `Weav__SSRC_R1.pdf` ngày 04/12.
2. ~~Giai đoạn 3~~ đã xong ngày 04/12. Việc tiếp theo nếu còn thời gian:
   - sinh phần mô tả cấu hình trong prompt trực tiếp từ lược đồ nút (hiện vẫn viết tay; ba lỗi của lần 2 đã sửa ở lần 3);
   - chạy E6 lặp nhiều lần;
   - E7 trên container thật.
3. Còn mở: danh sách tác giả các mục "and others" (Syed, Beurer-Kellner, McDonnell); xem lại trang n8n `rate-limits` có nói về "Retry On Fail". Số trang bài Sagas đã có (249–259).
