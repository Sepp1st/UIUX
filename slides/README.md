# EnglishConnect — Topic Identification

Bộ **1 trang bìa + 3 slide nội dung tiếng Anh** (4 trang PDF), khổ **16:9**, dùng đúng theme **HUST red** từ
`../HUST_THEME_BEAMER___LATEX_BY_FRC/`.

## Nội dung

Trang bìa: EnglishConnect, môn học, giảng viên và ba thành viên; không tính vào số slide nội dung.

1. **Motivation, objectives and users:** nhu cầu học tập, mục tiêu dự án, ba nhóm người dùng, trình độ và chủ đề.
2. **Proposed features and learning workflow:** luồng đăng ký, học bài, ba dạng quiz/exercise, game, chat/voice, teacher tạo quiz và admin thêm game.
3. **Architecture and networking approach:** Java client–server, TCP/UDP, giao thức ELP/1, xử lý socket và mục tiêu demo liên máy.

Nội dung là đề xuất dự án dựa trên `../PROJECT_PLAN.md`, không mô tả các tính năng đã triển khai. Không có mục lục, transition hay slide cảm ơn; PDF có đúng **4 trang**, với ba slide nội dung đánh số **1–3** sau trang bìa.

## Thành viên

| Họ tên | MSSV |
|---|---|
| Đoàn Trọng Hoà | 20235935 |
| Trương Minh Hằng | 20235928 |
| Lê Vũ Bảo Châu | 20235900 |

**Giảng viên:** Assoc. Prof. Dr. Trương Thị Diệu Linh. Chức danh “PGS.TS” được viết bằng tiếng Anh là “Associate Professor, Doctor”, viết tắt trên slide là **Assoc. Prof. Dr.**

Sửa tên, MSSV, giảng viên, tên đề tài và thời gian trong `metadata.tex`. Mã nhóm chưa được cung cấp nên chưa đưa vào slide.

## Cấu trúc

```text
slides/
├── topic-identification.tex  # 1 trang bìa + 3 slide nội dung
├── metadata.tex              # Thông tin đề tài và nhóm
├── beamerthemeHUST.sty       # Bản sao nguyên gốc theme FRC
├── images/                  # Các nền hust-red-169-* nguyên gốc
├── build.sh                 # Build trên Linux/macOS
├── .vscode/settings.json    # Recipe XeLaTeX cho LaTeX Workshop
└── build/
    └── topic-identification.pdf
```

## Build nhanh trên máy hiện tại

Mở terminal tại `ProjectNetProg/slides`:

```bash
./build.sh
```

PDF nằm tại **`build/topic-identification.pdf`**.

Máy hiện tại có bản Tectonic 0.17.0 Linux x86_64 được chuẩn bị cục bộ trong `.tools/tectonic`. Thư mục `.tools/` không được đưa vào Git và không cần mang sang Windows. Lần build đầu, Tectonic cần Internet để tải các gói TeX/font; những lần sau dùng cache. Script cũng hỗ trợ Tectonic trong PATH, `latexmk` + XeLaTeX, hoặc XeLaTeX chạy hai lượt.

## Ubuntu / Debian với TeX Live

```bash
sudo apt update
sudo apt install latexmk texlive-xetex texlive-latex-recommended texlive-latex-extra texlive-pictures fonts-lmodern
cd /path/to/ProjectNetProg/slides
latexmk -xelatex -interaction=nonstopmode -halt-on-error -outdir=build topic-identification.tex
```

Font sử dụng là **Latin Modern Sans**, cùng họ font `lmodern` trong mẫu FRC. Tiêu đề thanh trên dùng nét thường theo mẫu. Các file OpenType `lmsans10-*` được nạp qua `fontspec` để hỗ trợ tên tiếng Việt có dấu; chọn **XeLaTeX hoặc Tectonic**, không chọn pdfLaTeX.

## Windows

1. Cài [MiKTeX](https://miktex.org/download) và cho phép cài package thiếu, hoặc cài TeX Live.
2. Đảm bảo có `beamer`, `fontspec`, `pgf`, `etoolbox` và font Latin Modern (gói `lm`).
3. Mở PowerShell trong thư mục `slides` và chạy:

```powershell
New-Item -ItemType Directory -Force build | Out-Null
xelatex -interaction=nonstopmode -halt-on-error -output-directory=build topic-identification.tex
xelatex -interaction=nonstopmode -halt-on-error -output-directory=build topic-identification.tex
```

Nếu có `latexmk` và Perl, có thể dùng một lệnh:

```powershell
latexmk -xelatex -interaction=nonstopmode -halt-on-error -outdir=build topic-identification.tex
```

Tectonic là lựa chọn khác: cài bản Windows từ [trang phát hành chính thức](https://github.com/tectonic-typesetting/tectonic/releases), thêm vào PATH và chạy `tectonic --outdir build topic-identification.tex`.

## Overleaf và VS Code

- **Overleaf:** upload `topic-identification.tex`, `metadata.tex`, `beamerthemeHUST.sty` và thư mục `images/`; đặt main document là `topic-identification.tex`, compiler là **XeLaTeX**. Không upload `.tools/` hoặc `build/`.
- **VS Code:** mở riêng thư mục `slides` để dùng `.vscode/settings.json`, cài LaTeX Workshop, mở file chính rồi chọn recipe **XeLaTeX (latexmk)**. Recipe này cần XeLaTeX, latexmk và Perl trong PATH.

## Theme và nguồn nội dung

- Theme: **HUST Beamer Theme**, “Made by Habee from FRC — FaMI Rebel Club”, theo header của file gốc `beamerthemeHUST.sty` ngày 12/12/2025.
- Theme và ảnh được sao chép từ thư mục người dùng cung cấp `../HUST_THEME_BEAMER___LATEX_BY_FRC/`; file `.sty` và ảnh không bị chỉnh sửa.
- Hai lựa chọn chính trong source là `aspectratio=169` và `\usepackage[red,169]{beamerthemeHUST}`. Trang nội dung dùng `\useThinBar` và `\useStyleLogoOnly`, tương ứng với ảnh nền `images/hust-red-169-content-logo.png`.
- Source ghi đè lề, font, cách căn chữ; dịch nhãn `Người thực hiện:` thành `Project team:` và dùng bộ đếm frame cho số slide bằng `\patchcmd`. Sau trang bìa, `\resetPageCount` bắt đầu số slide nội dung từ 1. Artwork/logo song ngữ của HUST giữ nguyên như mẫu; nội dung thuyết trình bằng tiếng Anh, tên người giữ dấu tiếng Việt.
- Repository [GraduationThesisTemplate](https://github.com/ledangquangdangquang/GraduationThesisTemplate) đã được clone vào thư mục cùng cấp theo yêu cầu ban đầu. Bộ slide này dùng **theme FRC đã đính chính**, không phụ thuộc repository luận văn đó.

## Kiểm tra sau khi build

Trên Linux có `poppler-utils`:

```bash
pdfinfo build/topic-identification.pdf
pdftotext -layout build/topic-identification.pdf -
```

Kết quả cần có **4 pages**, kích thước xấp xỉ **453.54 × 255.12 pt** (16:9). Kiểm tra tên giảng viên, các tên có dấu và cả 3 MSSV; trang bìa không đánh số, ba trang sau đánh số 1–3. Xem trực quan PDF để bảo đảm nội dung không chạm logo/footer của theme.
