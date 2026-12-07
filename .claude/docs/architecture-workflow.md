# Kiến trúc & quy trình

## Git flow
- `main` luôn build được. Tính năng: `feat/<tên>`, sửa lỗi: `fix/<tên>`.
- Commit nhỏ, một mục đích. Message: `<type>: <mô tả>` (feat/fix/refactor/docs/chore).
- Không commit `bin/`, `obj/`, `*.log`, `App_Data/*.db*`, `.claude/settings.local.json`, secret.

## Tạo file ở đâu
| Thứ cần tạo | Vị trí | Ghi chú |
|---|---|---|
| Trang | `Views/<Controller>/<Action>.cshtml` | chỉ render ViewModel |
| Mảnh UI tái dùng | `Views/Shared/_<Tên>.cshtml` | partial, trả qua `PartialView` cho AJAX |
| UI có logic dựng dữ liệu | `ViewComponents/<Tên>ViewComponent.cs` + `Views/Shared/Components/<Tên>/Default.cshtml` | |
| Endpoint | `Controllers/<Tên>Controller.cs` | gọi Service, không gọi DB |
| Nghiệp vụ | `Services/I<Tên>Service.cs` + `Services/<Tên>Service.cs` | đăng ký DI ở `Program.cs` |
| Truy vấn | `Repositories/I<Tên>Repository.cs` + impl | SQL tham số hoá |
| Entity | `Models/Entities/` | ánh xạ bảng |
| ViewModel / DTO | `Models/ViewModels/`, `Models/Dtos/` | |
| Tiện ích thuần | `Helpers/` | static, không phụ thuộc DI |
| JS theo trang | `wwwroot/js/<trang>.js` | nạp trong `@section Scripts` |
| CSS theo trang | `wwwroot/css/<trang>.css` hoặc `<View>.cshtml.css` (CSS isolation) | |
| Script DB | `Database/Migrations/<yyyyMMddHHmm>_<tên>.up.sql` + `.down.sql` | xem database-safety.md |
| File DB SQLite | `App_Data/mapcheckpt.db` | không commit |
| Test | `MapCheckPT.Tests/` (project riêng, khi cần) | |

## Quy trình mỗi thay đổi
1. Đọc `plans/00-context-memory.md`.
2. Xác định tầng chạm tới (View → Controller → Service → Repository).
3. Code từ dưới lên: Repository → Service → Controller → View/JS.
4. `dotnet build -v q -clp:ErrorsOnly`; kiểm tay trên http://localhost:5053.
5. Cập nhật `00-context-memory.md` (việc dở, quyết định).

## Khi nào gọi subagent
- `system-architect`: thêm tầng/gói, đổi cách truy cập DB, đổi cấu trúc thư mục.
- `database-auditor`: mọi script schema/migration, query sửa dữ liệu hàng loạt.
- `code-reviewer`: trước khi commit tính năng có form/API/SQL.
