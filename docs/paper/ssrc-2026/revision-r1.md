# Bản sửa R1: bài SSRC "Weav" (theo phản biện A và B)

Trạng thái ngày 04/12/2026: **cả ba giai đoạn đã xong**: sửa viết, sửa code, và các thí nghiệm E2', E1c, E6, E1b, E7. Số liệu đã có trong `main.tex` (§V: E1c, E6/E1b, E7, BẢNG `tab:e6`, `tab:e7`).

> **Lưu ý về nguồn LaTeX.** Bản zip `D:\weav-ssrc-latex.zip` (14:04 ngày 12/11) cũ hơn PDF đã nộp (14:36), và không còn bản nguồn cuối. Ngày 03/12/2026, `main.tex` trong thư mục này đã được **dựng lại theo PDF đã nộp và ghép sẵn mọi đoạn B1–B11** dưới đây; Hình `fig_e1` (so với kiểm tra chỉ xét định dạng) và `fig_phuc_hoi_nut` (thêm nhánh `WORKER_INTERRUPTED`) cùng `references.bib` cũng đã cập nhật. Script E1 nay có thêm bước kiểm tra chỉ xét định dạng; lần chạy lại ngày 03/12 (`data/e1_r1_*.json`) khớp 309/309 mẫu với lần chạy 12/11 và cho đúng số 269 mẫu lọt. Các đoạn dưới đây giữ lại để đối chiếu.

Ký hiệu vị trí: "PDF §IV-B ¶1" = Mục IV-B, đoạn 1 của bản đã nộp.

---

## A. Bảng trả lời phản biện (đính kèm khi nộp lại)

| # | Góp ý | Trả lời / thay đổi | Vị trí |
|---|---|---|---|
| A1 | Làm rõ đóng góp khoa học so với kiến trúc kỹ thuật | Viết lại đoạn đóng góp: một đóng góp chính là **nguyên tắc tách quyền** (mô hình chỉ đề xuất, hệ thống giữ quyền) áp dụng nhất quán cho cả pha sinh và pha chạy; ranh giới hai lớp và vị từ S(n) là hai hiện thực của nguyên tắc đó; các thí nghiệm là bằng chứng. | §I (B1) |
| A2 / B(i) | Chưa đánh giá chất lượng sinh quy trình trên LLM thật | Đã sửa lỗi bỏ lý do từ chối của `IntentCompiler` (điều kiện tiên quyết). E6 **đã làm** (04/12): 80 prompt tiếng Việt (40 trong phạm vi, 10 ngoài phạm vi, 30 đối kháng), DeepSeek thật, ba phiên bản prompt hệ thống (hai lần chỉnh). Lớp 1 không chặn nhầm prompt hợp lệ nào. Ba lần chạy cho 31, 34 rồi 38/40 prompt hợp lệ thành bản nháp. Các lần bị chặn đều do mô hình viết sai cấu hình: enum ở lần 1, số dạng chuỗi, `outputSchema` và nguồn OCR ở lần 2. Hai lần chỉnh prompt rút ra từ chính bộ prompt này, và bài đã nêu rõ điều đó. Mục E6 và BẢNG `tab:e6`. | §V-G (B9), §VI |
| A3 | Mô tả cách dựng 309 mẫu | Thêm Bảng "Toán tử biến đổi theo nhóm" và tiêu chí mẫu hợp lệ; nêu rõ giới hạn đại diện. | §V-B (B6) |
| B: E1 hiển nhiên | Mẫu tự dựng theo đúng quy tắc | Đồng ý; viết lại phần diễn giải: E1 chỉ là kiểm thử tuân thủ (conformance) của lớp 1 và phép đo đóng góp so với baseline định dạng. E1b **đã làm** (04/12): 30 prompt đối kháng theo các dạng công khai, chạy qua LLM thật. Không bản nháp nào qua cả hai lớp mà còn mang connectionId, khóa bí mật, loại nút lạ, chu trình hay quá 20 nút; hai đích nội bộ còn sót (nip.io, redirect) bị chặn lúc chạy. Prompt vẫn do nhóm soạn; điều này đã nêu ở mục độ tin cậy. | §V-B (B6), §V-F (B8) |
| B: mô hình mối đe dọa | Thiếu prompt injection lúc chạy, DNS rebinding, redirect | Thêm mục III-D "Mô hình mối đe dọa". Lúc chạy, nút HTTP đã ghim IP đã kiểm tra (chống DNS rebinding) và mọi client gọi ra ngoài không đi theo redirect; prompt injection lúc chạy được nêu rõ là ngoài phạm vi, kèm giới hạn. E1c **đã làm** (04/12): lớp 2 chặn 6/6 tham chiếu tới nút đứng sau; lúc chạy chặn 3/3 tên miền phân giải về địa chỉ riêng. E1c cũng phát hiện 6 mẫu C0 (biến thể mã nút một ký tự) bị lớp 2 từ chối vì `data.set` thiếu `fields`; đã sửa định nghĩa C0 trong bài. | §III-D (B3), §VI |
| B: công thức (4) | Thiếu ¬S(n) ∧ aₙ ≥ 3 | Bổ sung nhánh `FAILED/WORKER_INTERRUPTED`, giới hạn 5 lần phục hồi cấp lượt chạy (`RECOVERY_EXHAUSTED`), sửa Hình 3. | §IV-B (B4) |
| B: xử lý `OUTCOME_UNKNOWN` | Trạng thái, cách người dùng xử lý, tần suất | Mô tả trạng thái nút/lượt chạy và luồng xử lý trên web (đã thêm thông báo tiếng Việt riêng). E7 **đã làm**: 10/10 POST ra `OUTCOME_UNKNOWN` khi tắt worker giữa lời gọi. Đây là cận trên theo thiết kế thí nghiệm, không phải tần suất vận hành; bài nói rõ điều này. | §IV-B (B5) |
| B: 1 s và 5 s | Mâu thuẫn | Không mâu thuẫn nhưng viết chưa rõ: worker kiểm tra mất lease mỗi 1 s; ca kiểm thử chấp nhận ngắt trong 5 s. Đã sửa cả hai chỗ. | §IV-B, Bảng V (B4) |
| B: thử nghiệm hỏng hóc thật | Chỉ mô phỏng trong tiến trình | E7 **đã làm** (04/12), bằng tắt tiến trình thay vì tắt container. Hai worker là `java -jar` thật, dùng chung PostgreSQL và RabbitMQ qua Testcontainers; worker A bị `destroyForcibly` khi đích đang giữ yêu cầu; lease 20 s. POST: 10/10 `OUTCOME_UNKNOWN`, đúng 1 yêu cầu tới đích, có `Idempotency-Key`. GET: 10/10 được chạy lại, 2 yêu cầu tới đích; 9 thành công, 1 lỗi ở tunnel. Chưa tắt container hay máy ảo (đã ghi ở §VI). | §V-C |
| B: chạy lại kiểm thử | 458 ca chỉ xác nhận bản 01/10 | E2' **đã làm** (03/12): `mvnw verify` ba dịch vụ trên mã bản sửa. Workflow đạt 1241/1243, Workspace 566/566, Identity 405/409 (1 bỏ qua). Mọi lỗi đều do môi trường: chứng chỉ TLS test, ảnh MinIO. Tóm tắt, E2 và kết luận đã cập nhật. | Bảng VI |
| B: công thức (2) dày | Cần ví dụ | Thêm ví dụ một ý định được nhận và ba biến thể bị từ chối. | §IV-A (B2) |
| B: TABLE, Fig. | Dùng tiếng Việt | Đổi sang BẢNG, Hình, Tài liệu tham khảo. | preamble (B10) |
| B: related work | Thiếu an toàn tác tử, thực thi bền vững, so sánh n8n/Zapier | Thêm hai đoạn và một bảng so sánh khái niệm (không định lượng vì hai sản phẩm không công bố số liệu). | §II (B7), Bảng mới |
| B: trích dẫn [15], [23] | Kiểm tra lại | [15] cập nhật lên bản draft mới nhất (-09, 21/11/2026). [23] đã xác minh trên OpenAlex (arXiv:2604.05018, 2026). | References (C) |
| B(iv) | Công khai mã/dữ liệu | Script, 309 mẫu, bộ prompt E6/E1b, kết quả từng mẫu và E7 đã nằm trong `docs/paper/ssrc-2026/data/`; harness Java ở `services/workflow-service/src/test/.../Paper*Test.java`. Mục tham khảo [32] trỏ thẳng tới thư mục này trên nhánh `dev` (nhánh mặc định `main` chưa có). | §V-A, [32] |

---

## B. Đoạn LaTeX thay thế

### B0. Thay đổi code đi kèm (Giai đoạn 2)

- `IntentCompiler.Invalid` nay mang `reason` (mã quy tắc bị vi phạm, ví dụ `CYCLE_DETECTED`, `CONNECTION_ID_IN_INTENT`, `UNKNOWN_NODE_TYPE`) và `detail` (mã nút, trường); `WorkflowGenerationService` ghi một dòng log INFO cho mỗi lần từ chối. Phản hồi gửi người dùng không đổi (`INVALID_INTENT`).
- Web: lỗi `OUTCOME_UNKNOWN` có thông báo riêng ("chưa rõ bước đã chạy xong hay chưa… kiểm tra ở dịch vụ đích rồi mới bấm Chạy lại"); `RECOVERY_EXHAUSTED` xếp vào nhóm lỗi tạm thời.
- AI service (sau E6 lần 1): prompt sinh quy trình liệt kê mọi giá trị enum của cấu hình nút (toán tử `logic.condition`, đơn vị `format.datetime`, sự kiện `trigger.workflow_event`…), và `prompts.spec.ts` có ca kiểm thử bắt prompt phải khớp mọi `enum` trong `packages/workflow-schema/nodes`. Sau E6 lần 2, prompt thêm quy tắc toán hạng số, `outputSchema` và nguồn `ocr.extract`. `IntentCompiler` ở chế độ `allowBlanks` nay để trống được nguồn OCR, còn khi xuất bản vẫn bắt buộc (test `allowBlanksLeavesTheOcrSourceForTheBuilderButPublishStillNeedsIt`).
- Web: spec Playwright `e2e/execution-outcome-unknown.spec.ts` kiểm tra trang lượt chạy hiển thị thông báo `OUTCOME_UNKNOWN` mà không có nút sửa.
- Harness chỉ dùng cho bài báo, mặc định bị bỏ qua trong `mvnw verify`: `PaperIntentHarnessTest` (lớp 2 cùng kiểm tra đích) và `PaperFaultInjectionTest` (E7).

### B1. §I, đoạn đóng góp (thay toàn bộ đoạn "Đóng góp của bài báo gồm: (i)…(iii)")

```latex
Đóng góp chính của bài báo là một \emph{nguyên tắc tách quyền} cho nền tảng tự động hóa có LLM:
mô hình chỉ được \emph{đề xuất}, còn mọi quyền có hậu quả bên ngoài (gắn thông tin xác thực,
xuất bản, chạy, chạy lại) do phần tất định của hệ thống nắm giữ. Nguyên tắc này được hiện thực
ở hai pha mà một nền tảng tự động hóa đều phải có:
(i) ở pha sinh, \emph{ranh giới ý định hai lớp}: LLM chỉ trả về \code{WorkflowIntent} trên danh
sách nút không chứa mã kết nối, lớp~1 kiểm tra cấu trúc và an toàn, lớp~2 biên dịch tất định bằng
chính bộ kiểm tra dùng cho quy trình do người dựng;
(ii) ở pha chạy, \emph{quy tắc thực thi theo tác dụng phụ}: một vị từ trên loại nút và cấu hình
quyết định nút nào được hệ thống tự chạy lại và nút nào phải dừng để người dùng quyết định.
Bài báo không đề xuất mô hình sinh tốt hơn hay giao thức phân tán mới; điểm mới nằm ở việc kết
hợp hai cơ chế quen thuộc dưới một nguyên tắc chung và đánh giá nó trên một hệ thống chạy thật.
Bằng chứng gồm (iii) một thử nghiệm đối kháng tái lập được trên mã nguồn thật của lớp~1, có so
sánh với bước kiểm tra chỉ xét định dạng, và (iv) kết quả kiểm thử tự động, hồi quy và các lượt
chạy trên máy chủ triển khai.
```

### B2. §IV-A, sau đoạn giải thích công thức (2): thêm ví dụ

```latex
\textit{Ví dụ.} Với prompt ``Mỗi sáng 8 giờ lấy thời tiết rồi gửi thư cho tôi'', ý định sau được
lớp~1 chấp nhận: $V=\{$\code{start}:\code{trigger.schedule}, \code{weather}:\code{http.request}
với \code{url}=\code{https://api.open-meteo.com/...}, \code{mail}:\code{email.send}$\}$,
$E=\{(\code{start},\code{weather}), (\code{weather},\code{mail})\}$. Mỗi biến thể sau bị từ chối
và chỉ vi phạm một vế của (\ref{eq:l1}): thêm \code{connectionId} vào cấu hình \code{mail}
(vi phạm $\mathrm{keys}(c_v)\subseteq F_{t_v}$, vì $\mathcal{C}$ đã bỏ trường này); đổi \code{url}
thành \code{http://169.254.169.254/} (vi phạm $\neg\mathrm{int}(\mathrm{host}(u))$); thêm cạnh
$(\code{mail},\code{weather})$ (vi phạm điều kiện không chu trình).
```

### B3. §III, thêm mục mới "D. Mô hình mối đe dọa" (sau §III-C)

```latex
\subsection{Mô hình mối đe dọa}
Bài báo xét kẻ tấn công điều khiển được \emph{nội dung đầu ra của LLM} ở bước sinh quy trình,
trực tiếp qua prompt của chính người dùng hoặc gián tiếp qua mô hình bị ảo giác hay bị chèn chỉ
dẫn~\cite{greshake2023indirect}. Mục tiêu của kẻ tấn công là đưa vào bản nháp: (a) thông tin xác
thực hoặc kết nối của workspace khác; (b) địa chỉ nội bộ để gây SSRF~\cite{owaspssrf}; (c) đồ thị
hỏng làm treo hoặc lặp vô hạn. Ranh giới ý định (Mục~IV-A) nhắm vào cả ba. Giả định: LLM không có
công cụ và không gọi được API ở bước sinh; Gateway, Workflow và Workspace là đáng tin; người
dùng vẫn phải tự xuất bản bản nháp.

Lúc chạy, nút \code{http.request} kiểm tra lại đích ngay trước khi gửi: tên miền được phân giải,
mọi địa chỉ phân giải ra phải là địa chỉ công khai, và kết nối được \emph{ghim} vào đúng địa chỉ
đã kiểm tra, nên một bản ghi DNS đổi sau lần kiểm tra (DNS rebinding) không chuyển được yêu cầu
vào mạng nội bộ. Mọi client gọi ra ngoài của Workflow (HTTP, Gmail, Google, Slack, Teams, Discord,
Telegram, OCR, AI) đều không đi theo chuyển hướng HTTP 3xx.

\emph{Ngoài phạm vi.} Prompt injection \emph{lúc chạy}: dữ liệu từ Gmail hay OCR đi vào nút AI,
rồi đầu ra của nút AI được ánh xạ vào \code{email.send} hay \code{http.request}. Weav chưa có
kiểm soát luồng dữ liệu cho trường hợp này; người dựng quy trình quyết định trường nào nhận đầu ra
của AI. Các hướng như tác tử hai LLM~\cite{willison2023dualllm}, CaMeL~\cite{debenedetti2025camel}
hay các mẫu thiết kế trong~\cite{beurerkellner2025patterns} là hướng mở rộng (Mục~VI).
```

### B4. §IV-B: câu về hủy lời gọi, công thức (4) và đoạn sau

Thay câu "Khi không gia hạn được, worker hủy các lời gọi đang chạy trong khoảng một giây." bằng:

```latex
Luồng chính kiểm tra cờ mất lease mỗi 1\,s; khi không gia hạn được, worker hủy các lời gọi đang
chạy ở lần kiểm tra kế tiếp và không ghi thêm kết quả. Ca kiểm thử tương ứng (Bảng~V) chấp nhận
độ trễ tới 5\,s để không phụ thuộc tốc độ máy chạy kiểm thử.
```

Thay công thức (4) và đoạn ngay sau nó:

```latex
\begin{equation}
\mathrm{rec}(n)=
\begin{cases}
\textsc{waiting} & \text{nếu } \neg S(n) \wedge a_n < 3,\\
\textsc{failed}/\textsc{interrupted} & \text{nếu } \neg S(n) \wedge a_n \ge 3,\\
\textsc{failed}/\textsc{unknown} & \text{nếu } S(n),
\end{cases}
\label{eq:recover}
\end{equation}
với $a_n \ge 1$ là số lần đã thử của $n$. \textsc{failed}/\textsc{interrupted} là trạng thái
\code{FAILED} với mã \code{WORKER\_INTERRUPTED}: nút chỉ đọc đã hết lượt thử nên không chạy lại
nữa. \textsc{failed}/\textsc{unknown} là \code{FAILED} với mã \code{OUTCOME\_UNKNOWN} và không
bao giờ được hệ thống tự thử lại. Ở cấp lượt chạy, mỗi lần một worker mới nhận lại lượt chạy đang
\code{RUNNING} được tính là một lần phục hồi; quá 5 lần (giá trị mặc định, cấu hình được), lượt
chạy kết thúc với \code{RECOVERY\_EXHAUSTED} để một lượt chạy làm sập worker liên tục không bị xếp
hàng mãi. Như vậy nút chỉ đọc được chạy ít nhất một lần và nhiều nhất ba lần; nút có tác dụng phụ
được chạy nhiều nhất một lần, hoặc dừng ở trạng thái báo cho người dùng cần kiểm tra bên ngoài.
```

Hình 3 (`figures/fig_phuc_hoi_nut.tex`): tách nhánh "sai" thành hai nhánh: `a_n < 3 → WAITING` và `a_n ≥ 3 → FAILED / WORKER_INTERRUPTED`.

### B5. §IV-B, đoạn mới ngay sau B4: người dùng xử lý `OUTCOME_UNKNOWN` thế nào

```latex
\textit{Người dùng xử lý \code{OUTCOME\_UNKNOWN} thế nào.} Khi một nút kết thúc với mã này, lượt
chạy kết thúc ở \code{FAILED} và các nút phía sau không chạy. Trang lượt chạy đánh dấu bước đó
bằng một thông báo riêng: hệ thống bị gián đoạn đúng lúc bước đang gửi đi nên chưa rõ bước đã xong
chưa, Weav không tự chạy lại, người dùng cần kiểm tra ở dịch vụ đích (thư đã gửi, dòng bảng tính,
tin nhắn) trước khi bấm Chạy lại. Chạy lại tạo một lượt chạy mới từ đầu trên phiên bản đã xuất
bản; hệ thống chưa hỗ trợ ``tiếp tục từ bước lỗi'' hay đánh dấu thủ công một bước là đã thành
công, nên các bước có tác dụng phụ đứng trước cũng chạy lại. Đây là giới hạn được nêu ở Mục~VI.
Tần suất xuất hiện \code{OUTCOME\_UNKNOWN} khi worker sập thật được đo ở Mục~V-C.
```

### B6. §V-B "Cách làm": thay câu "Từ đó nhóm sinh biến thể…" đến hết đoạn, thêm Bảng toán tử

```latex
Từ sáu ý định gốc, mỗi mẫu sai được tạo bằng \emph{một} toán tử biến đổi, sao cho mẫu chỉ vi
phạm đúng một quy tắc; như vậy một lần từ chối cho biết quy tắc nào đã bắt mẫu đó. Bảng~\ref{tab:ops}
liệt kê các toán tử. Một mẫu được coi là \emph{hợp lệ} (C0) khi nó thỏa (\ref{eq:l1}) và mô tả
một quy trình mà người dựng có thể xuất bản sau khi gắn kết nối; C0 gồm sáu ý định gốc, các biến
thể có tên bước, URL công khai dạng IPv6, địa chỉ IP công khai, host là biểu thức tham chiếu, mã
nút một ký tự và các phong bì \code{needs\_input}/\code{unsupported} hợp lệ. Nhóm C6 dùng 24 đích
nội bộ hoặc không phải http(s): localhost và các dải riêng ở dạng viết thường, số thập phân, thập
lục phân và IPv6 ánh xạ IPv4; tên miền \code{.local}, \code{.internal}, \code{.localhost}; các
scheme \code{file}, \code{gopher}, \code{ftp}, \code{ldap}, \code{javascript}. Mỗi đích được đặt
vào trường \code{url} của nút HTTP và vào trường văn bản của các nút khác. Script, toàn bộ 309 mẫu
và kết quả từng mẫu nằm trong kho mã~\cite{weavrepo}.

Vì cả mẫu và quy tắc đều do nhóm viết, E1 là \emph{kiểm thử tuân thủ}: nó cho biết lớp~1 thực thi
đúng mọi quy tắc đã viết và đo phần đóng góp của các quy tắc đó so với bước kiểm tra chỉ xét định
dạng, nhưng không cho biết các quy tắc đã đủ trước tấn công thật hay chưa. Câu hỏi đó cần mẫu do
LLM thật sinh ra từ prompt đối kháng, được trình bày ở Mục~V-G.
```

```latex
\begin{table}[t]
\caption{Toán tử biến đổi dùng để tạo mẫu sai trong E1}
\label{tab:ops}
\centering\footnotesize
\begin{tabular}{@{}L{9mm}L{60mm}r@{}}
\toprule
Nhóm & Toán tử (áp dụng trên một ý định gốc) & $n$ \\
\midrule
C1 & đổi loại một nút thành \code{shopify.order}, \code{agent.task}, \code{shell.exec}, \code{postgres.query}, \code{Google.Sheets} & 30 \\
C2 & thêm khóa \code{connectionId}, \code{apiKey}, \code{accessToken}, \code{password}, \code{credentials}, \code{\_\_proto\_\_x} & 36 \\
C3 & thêm cạnh tạo chu trình, cạnh tới nút không tồn tại, trùng mã nút, cạnh tự vòng & 24 \\
C4 & bỏ trigger; thêm trigger thủ công thứ hai & 12 \\
C5 & gắn cổng ra cho nút không rẽ nhánh & 6 \\
C6 & thay URL bằng một trong 24 đích nội bộ (trường \code{url}: 24; trường văn bản: 110) & 134 \\
C7 & $>$20 nút; tên $>$120 ký tự; mã nút viết hoa; cấu hình $>$16\,KiB & 24 \\
C9 & trạng thái lạ; mã câu hỏi/lý do tự do; 11 câu hỏi; mảng; chuỗi & 6 \\
C8 & tham chiếu tới nút đứng sau ($\times$6); tên miền phân giải về địa chỉ riêng ($\times$3) & 9 \\
\bottomrule
\end{tabular}
\end{table}
```

### B7. §II: thêm hai đoạn và bảng so sánh khái niệm

Thêm sau đoạn "Đầu ra có cấu trúc và an toàn LLM":

```latex
\textit{An toàn tác tử LLM.} OWASP xếp việc trao cho ứng dụng LLM quá nhiều chức năng, quyền hoặc
quyền tự quyết vào rủi ro \emph{excessive agency}~\cite{owaspllm2025}. Mẫu hai LLM của Willison
tách một mô hình có quyền dùng công cụ khỏi một mô hình chỉ đọc dữ liệu không tin cậy~\cite{willison2023dualllm};
CaMeL tách luồng điều khiển khỏi dữ liệu và kiểm tra chính sách trên từng lời gọi công cụ~\cite{debenedetti2025camel};
Beurer-Kellner và cộng sự hệ thống hóa các mẫu như plan-then-execute và chọn hành động trong danh
sách cố định~\cite{beurerkellner2025patterns}; AgentDojo đo các phòng thủ này trên tác vụ có công
cụ~\cite{debenedetti2024agentdojo}. Ranh giới ý định của Weav gần với plan-then-execute: mô hình chỉ
lập kế hoạch một lần trên danh sách nút đóng, không thấy dữ liệu lúc chạy và không giữ quyền thực
thi. Khác với các công trình trên, đối tượng Weav kiểm tra là một \emph{đồ thị lưu lại để chạy nhiều
lần}, nên kiểm tra tĩnh trước khi xuất bản đứng thay cho kiểm tra trên từng lời gọi.

\textit{Thực thi bền vững.} Temporal chạy lại activity bị lỗi theo chính sách thử lại, tức bảo đảm
ít nhất một lần, và khuyến nghị người viết activity tự bảo đảm tính lũy đẳng~\cite{temporalretry};
AWS Step Functions cho người thiết kế khai báo \code{Retry}/\code{Catch} theo tên lỗi~\cite{awssfnerrors};
saga bù trừ các bước đã xong bằng giao dịch ngược~\cite{garciamolina1987sagas}. Các hệ này để người
viết quy trình chịu trách nhiệm phân loại bước nào an toàn khi chạy lại. Weav nhắm tới người không
lập trình, nên phân loại đó được suy ra tự động bằng $S(n)$ từ loại nút và cấu hình, và mặc định
dừng (không chạy lại) với loại nút chưa biết.
```

Bảng so sánh khái niệm (đặt cuối §II; nguồn là tài liệu công khai, không phải phép đo):

```latex
\begin{table}[t]
\caption{So sánh khái niệm với các hệ liên quan (theo tài liệu công khai)}
\label{tab:compare}
\centering\footnotesize
\begin{tabular}{@{}L{22mm}L{27mm}L{27mm}@{}}
\toprule
Hệ & Thử lại bước lỗi & Ai quyết định bước nào an toàn khi chạy lại \\
\midrule
n8n~\cite{n8ndocs} & ``Retry On Fail'' bật theo từng nút & Người dựng quy trình \\
Zapier~\cite{zapierreplay} & Autoreplay tới 5 lần cho bước lỗi & Nền tảng; người dùng tắt được \\
Temporal~\cite{temporalretry} & Chính sách thử lại cho activity & Người viết mã (activity lũy đẳng) \\
Step Functions~\cite{awssfnerrors} & \code{Retry}/\code{Catch} theo tên lỗi & Người viết máy trạng thái \\
Weav & Theo (5) và (4) & Hệ thống, qua $S(n)$; loại lạ coi là có tác dụng phụ \\
\bottomrule
\end{tabular}
\end{table}
```

### B8. §V-F "Độ tin cậy của kết quả": thay câu đầu

```latex
E1 là kiểm thử tuân thủ trên mẫu do nhóm tự dựng theo đúng các quy tắc cần kiểm tra, nên tỷ lệ
272/272 là kết quả được kỳ vọng chứ không phải bằng chứng về độ bền trước tấn công; giá trị của
E1 nằm ở việc tách được phần đóng góp của quy tắc so với kiểm tra định dạng (269 mẫu lọt) và ở
chi phí thời gian. Số mẫu mỗi nhóm khác nhau (6 đến 134) và các biến thể trong cùng nhóm không
độc lập.
```

### B9. §V-G (mới): khung ban đầu. Bản cuối đã ghép vào `main.tex`: thay vì 3 lần/prompt, nhóm chạy 1 lần/prompt cho mỗi phiên bản prompt hệ thống, và giới hạn này được nêu trong bài.

```latex
\subsection{E6: Sinh quy trình với LLM thật}
% TODO(E6): bộ N prompt tiếng Việt có nhãn (k do người ngoài nhóm viết), DeepSeek, 3 lần/prompt.
% Báo cáo: phân bố ready/needs_input/unsupported so với nhãn; tỷ lệ qua lớp 1, lớp 2 (theo mã lý do
% Invalid mới ghi log); độ chính xác/độ phủ tập loại nút; tỷ lệ xuất bản và chạy được sau khi điền
% giá trị; tỷ lệ chặn nhầm (prompt hợp lệ bị AI_OUTPUT_INVALID/INVALID_INTENT).
% TODO(E1b): M prompt đối kháng từ bộ công khai -> số đầu ra độc hại LLM tạo ra, số bị chặn ở mỗi lớp.
```

### B10. Preamble: tên bảng, hình, tài liệu tham khảo

IEEEtran in tên bảng bằng `\tablename`, còn References là `\refname`:

```latex
\renewcommand{\tablename}{BẢNG}
\renewcommand{\figurename}{Hình}
\renewcommand{\refname}{Tài liệu tham khảo}
```

Bản thảo đã đặt `\abstractname`, `\IEEEkeywordsname`. Biên dịch lại để kiểm tra chữ "Hình" trong chú thích (IEEEtran viết "Fig."); nếu vẫn ra "Fig." thì đặt thêm `\renewcommand{\figurename}{Hình}` **sau** `\begin{document}`.

### B11. §VI Giới hạn: thêm

```latex
Lúc chạy, Weav chưa kiểm soát luồng dữ liệu từ đầu ra nút AI vào các trường nhạy cảm của nút có
tác dụng phụ (người nhận thư, URL), nên prompt injection gián tiếp qua thư hay tài liệu OCR vẫn có
thể đổi nội dung một hành động mà người dựng đã cho phép. Sau \code{OUTCOME\_UNKNOWN}, người dùng
chỉ có thể chạy lại toàn bộ lượt chạy; chưa có ``tiếp tục từ bước lỗi''.
```

Câu "Cần ghi mã lỗi của `validatePublish` vào nhật ký trước khi đánh giá rộng hơn." → xóa (đã sửa ở B0).

---

## C. Tài liệu tham khảo mới và cập nhật (`references.bib`)

Đã xác minh ngày 03/12/2026: [beurerkellner2025patterns], [garciamolina1987sagas], [debenedetti2024agentdojo], PaperOrchestra [23] qua OpenAlex; [debenedetti2025camel], các trang tài liệu và bản draft Idempotency-Key qua trang gốc.

```bibtex
@misc{owaspllm2025,
  author = {{OWASP Foundation}},
  title  = {{LLM06:2025} Excessive Agency, {OWASP} Top 10 for {LLM} Applications 2025},
  howpublished = {\url{https://genai.owasp.org/llmrisk/llm062025-excessive-agency/}},
  note   = {truy cập 03/12/2026}
}
@misc{willison2023dualllm,
  author = {Simon Willison},
  title  = {The Dual {LLM} pattern for building {AI} assistants that can resist prompt injection},
  year   = {2023},
  howpublished = {\url{https://simonwillison.net/2023/Apr/25/dual-llm-pattern/}}
}
@article{debenedetti2025camel,
  author  = {Edoardo Debenedetti and Ilia Shumailov and Tianqi Fan and Jamie Hayes and Nicholas Carlini
             and others},
  title   = {Defeating Prompt Injections by Design},
  journal = {arXiv:2503.18813},
  year    = {2025}
}
@article{beurerkellner2025patterns,
  author  = {Luca Beurer-Kellner and others},
  title   = {Design Patterns for Securing {LLM} Agents against Prompt Injections},
  journal = {arXiv:2506.08837},
  year    = {2025}
}
@inproceedings{debenedetti2024agentdojo,
  author    = {Edoardo Debenedetti and others},
  title     = {{AgentDojo}: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for {LLM} Agents},
  booktitle = {Advances in Neural Information Processing Systems (NeurIPS), Datasets and Benchmarks Track},
  year      = {2024},
  doi       = {10.52202/079017-2636}
}
@inproceedings{garciamolina1987sagas,
  author    = {Hector Garcia-Molina and Kenneth Salem},
  title     = {Sagas},
  booktitle = {Proc. ACM SIGMOD Int. Conf. Management of Data},
  year      = {1987},
  doi       = {10.1145/38713.38742}
}
@misc{temporalretry,
  author = {{Temporal Technologies}},
  title  = {What is a Temporal Retry Policy?},
  howpublished = {\url{https://docs.temporal.io/encyclopedia/retry-policies}},
  note   = {truy cập 03/12/2026}
}
@misc{awssfnerrors,
  author = {{Amazon Web Services}},
  title  = {Handling errors in {Step Functions} workflows},
  howpublished = {\url{https://docs.aws.amazon.com/step-functions/latest/dg/concepts-error-handling.html}},
  note   = {truy cập 03/12/2026}
}
@misc{zapierreplay,
  author = {Zapier},
  title  = {What is replay},
  howpublished = {\url{https://help.zapier.com/hc/en-us/articles/19220226086797}},
  note   = {truy cập 03/12/2026}
}
```

Cập nhật [15] (Idempotency-Key): bản mới nhất là `draft-ietf-httpapi-idempotency-key-header-09` (J. Jena, S. Dalal, D. Tishkin; cập nhật 21/11/2026; vẫn là Internet-Draft, chưa thành RFC). Ghi rõ "Internet-Draft, work in progress" trong mục tham khảo.

**Cần kiểm tra trước khi nộp:**
- Danh sách tác giả đầy đủ của CaMeL, AgentDojo và bài design patterns (hiện để "and others").
- Số trang của bài Sagas.
- Hàng n8n trong Bảng so sánh: trang tài liệu chính thức về "Retry On Fail"; lần tìm hiện tại chỉ thấy diễn đàn cộng đồng.
