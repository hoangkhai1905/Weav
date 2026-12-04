# Bài báo SSRC: Weav

- `main.tex`: bài báo (IEEEtran conference, hai cột, tiếng Việt). Bản R1 (03/12/2026): dựng lại theo PDF đã nộp ngày 12/11/2026 và sửa theo phản biện; danh sách thay đổi trong `revision-r1.md`.
- `references.bib`: tài liệu tham khảo (IEEEtran.bst).
- `figures/`: 4 hình vẽ bằng TikZ/pgfplots (không cần ảnh ngoài).
- `data/`: thử nghiệm E1:
  - `intent_guard_eval.mts`: script;
  - `e1_results.json` và `e1_summary.json`: lần chạy 12/11/2026, nguồn của số liệu thời gian trong bài;
  - `e1_r1_results.json` và `e1_r1_summary.json`: lần chạy lại 03/12/2026, có thêm cột chỉ xét định dạng.
- `data/`: thử nghiệm bổ sung sau phản biện (03--04/12/2026):
  - E1c: `e1_r1_results_layer1_passed.json` (35 ý định lọt lớp 1) → `e1c_results.json` (lớp 2 và kiểm tra đích lúc chạy);
  - E6/E1b: `e6_prompts.json` (40 prompt trong phạm vi, 10 ngoài phạm vi, 30 đối kháng), `e6_generate_eval.mts` (gọi `generate()` thật với DeepSeek), `e6_analyze.mjs` (tổng hợp);
    lần 1 (prompt cũ): `e6_results.json`, `e6_layer2_results.json`, `e6_summary.json`; lần 2 (prompt đã liệt kê giá trị enum): `e6_r2_*`; lần 3 (thêm quy tắc số, `outputSchema`, nguồn OCR; bản nháp được để trống nguồn OCR): `e6_r3_*`;
  - E7: `e7_results.json` (tắt worker thật giữa lời gọi, xem `PaperFaultInjectionTest`).
  Kiểm tra lớp 2 dùng `services/workflow-service/src/test/java/.../generation/PaperIntentHarnessTest.java`, chỉ chạy khi có `-Dweav.paper.in`.

## Biên dịch
Overleaf: New Project → Upload Project → chọn zip của thư mục này → Menu → Settings → Compiler = **XeLaTeX**.
Máy cá nhân: `xelatex main && bibtex main && xelatex main && xelatex main`.
Phông: dùng Times New Roman nếu máy có, nếu không dùng TeX Gyre Termes.

## Chạy lại E1
Cần `services/ai-service` đã `pnpm install` (để có `zod` và `typescript`).

- Có `tsx`: `npx tsx data/intent_guard_eval.mts <đường-dẫn-kho-Weav> e1_results.json`.
- Không có `tsx` (Node 22.15 trở lên), từ thư mục gốc kho Weav. Lần chạy 03/12 dùng cách này:
  `WEAV_TS_FROM=<kho>/services/ai-service/package.json node --import file:///<kho>/docs/paper/ssrc-2026/data/ts-hook.mjs docs/paper/ssrc-2026/data/intent_guard_eval.mts <kho> e1_r1_results.json`
  `data/ts-hook.mjs` dịch các tệp `.ts` bằng `typescript` của chính ai-service và tự thêm đuôi `.ts` cho import không có đuôi.

## Chạy lại E1c, E6/E1b, E7
Từ thư mục gốc kho Weav; Java cần `JAVA_TOOL_OPTIONS=-Duser.timezone=UTC`, chạy Maven trong `services/workflow-service`.

- Lớp 2 cho một tệp ý định: `./mvnw -B -q test -Dtest=PaperIntentHarnessTest -Dweav.paper.in=<ý-định.json> -Dweav.paper.out=<kết-quả.json>`.
- E6/E1b (cần `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL` trong `.env`; script không ghi khóa ra tệp):
  `WEAV_TS_FROM=<kho>/services/ai-service/package.json node --import file:///<kho>/docs/paper/ssrc-2026/data/ts-hook.mjs docs/paper/ssrc-2026/data/e6_generate_eval.mts <kho> docs/paper/ssrc-2026/data/e6_prompts.json <out>.json`,
  rồi chạy lớp 2 trên `<out>_layer1_passed.json`, rồi `node data/e6_analyze.mjs <out>.json <lớp2>.json <tóm-tắt>.json`.
- E7 (cần Docker cho Testcontainers và `cloudflared`, vì chính sách đích chặn loopback): `./mvnw -B package -DskipTests`, rồi
  `./mvnw -B test -Dtest=PaperFaultInjectionTest -Dweav.paper.e7.jar=target/workflow-service-0.0.1-SNAPSHOT.jar -Dweav.paper.e7.cloudflared=<cloudflared.exe> -Dweav.paper.e7.trials=10 -Dweav.paper.out=<e7.json>`.

## Tác giả
Đã điền: Nguyễn Hoàng Khải (first author), Nguyễn Anh Xuân Trường (corresponding author), GVHD Nguyễn Vũ Lâm.
