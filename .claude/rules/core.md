# MapCheckPT — core (tự nạp; quy tắc chung ở ~/.claude/CLAUDE.md)

## Dự án
- Web bản đồ kiểm tra/check-in điểm.
- ASP.NET Core MVC · .NET 10 · Razor · Bootstrap 5 (wwwroot/lib) · SQLite (`App_Data/mapcheckpt.db`, gitignore).
- Một project: `MapCheckPT.csproj`, `MapCheckPT.slnx`. Dev: http://localhost:5053 (profile `http`).

## Phân bổ file (đủ: docs/architecture-workflow.md)
| Loại | Thư mục |
|---|---|
| UI | `Views/<Controller>/`, partial `Views/Shared/`, `ViewComponents/` |
| HTTP (mỏng) | `Controllers/` |
| Nghiệp vụ | `Services/` (interface + impl, DI) |
| Truy vấn DB | `Repositories/` |
| Entity/ViewModel/DTO | `Models/` |
| Tiện ích | `Helpers/` |
| JS/CSS riêng | `wwwroot/js/`, `wwwroot/css/` |
| Script DB | `Database/Migrations/*.up.sql` + `.down.sql` |
| Deploy | `deploy/` — `deploy\deploy.cmd` (IIS 10.0.60.52:9003), `-Rollback` |

## Cấm tuyệt đối
- Trộn UI với nghiệp vụ; query trong Controller/View; file ngoài cấu trúc trên.
- SQL nối chuỗi — luôn tham số hoá.
- Secret trong `appsettings*.json`/source — dùng `dotnet user-secrets` (dev), biến môi trường (prod).
- Sửa `wwwroot/lib/`; commit/xoá/ghi đè file `.db`.
- Ghi/xoá dữ liệu phá huỷ khi chưa hỏi → docs/database-safety.md.
- Thêm gói NuGet/đổi stack không có ADR trong `plans/decision-log.md`.

## View / AJAX
- View là Dumb UI: chỉ render ViewModel.
- 100% thao tác không reload: fetch + cập nhật DOM cục bộ, `event.preventDefault()`.
- Cấm `location.reload()`; event delegation trên `document`; fetch lỗi → fallback điều hướng thật.
- Đổi dữ liệu: POST + `[ValidateAntiForgeryToken]` + validate + kiểm quyền server.

## Code style (đủ: docs/coding-standards.md)
- Nullable bật, không `!` bừa · async đến tận DB, hậu tố `Async` · PascalCase public, `_camelCase` field, file-scoped namespace.

## Build / chạy
- Build: `dotnet build -v q -clp:ErrorsOnly` · Test (khi có): `dotnet test -v q --nologo`
- Hot reload (NỀN): `dotnet watch run --launch-profile http --non-interactive > watch.log 2>&1`
  → đọc `tail -n 30 watch.log`. Sửa Program.cs/DI/appsettings chưa nhận → dừng & chạy lại.

## Task → doc (`.claude/docs/`)
| Task | Doc |
|---|---|
| Tạo file mới, quy trình, git, subagent | architecture-workflow.md |
| Viết C#/JS/Razor | coding-standards.md |
| Cấu trúc, gói, cấu hình, cạm bẫy, lệnh | aspnet-architecture.md |
| Schema, migration, SQL, dữ liệu | database-safety.md |
| Tính năng mới / vùng xám | project-scope.md |
| Đầu task | `.claude/plans/00-context-memory.md` |
