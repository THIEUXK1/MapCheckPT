# ASP.NET Core architecture — MapCheckPT

## Cây thư mục (mục tiêu)
```
MapCheckPT/
├─ Program.cs            # DI, middleware, route
├─ Controllers/
├─ Services/             # nghiệp vụ (chưa có)
├─ Repositories/         # truy vấn SQLite (chưa có)
├─ Models/ (Entities, ViewModels, Dtos)
├─ ViewComponents/       # (chưa có)
├─ Helpers/              # (chưa có)
├─ Views/ (Home, Shared)
├─ Database/Migrations/  # *.up.sql / *.down.sql (DatabaseMigrator chạy .up lúc khởi động)
├─ App_Data/             # mapcheckpt.db — gitignore (chưa có)
├─ wwwroot/ (css, js, lib/bootstrap — vendored, không sửa)
└─ Properties/launchSettings.json
```

## Phụ thuộc
| Gói | Lý do |
|---|---|
| Microsoft.NET.Sdk.Web (net10.0) | MVC + Razor + static assets |
| Bootstrap 5 (wwwroot/lib) | UI layout |
| Truy cập SQLite | Microsoft.Data.Sqlite + Dapper (ADR 2026-12-07); migration SQL qua `Helpers/DatabaseMigrator` |
| _Thư viện bản đồ — CHƯA CHỐT_ | Leaflet/OpenLayers/… → ADR |

## Quy ước
- Route mặc định `{controller=Home}/{action=Index}/{id?}`; action AJAX trả `PartialView`/`Json`, nhiều thì tách `Controllers/Api/`.
- Cấu hình: `appsettings.json` → `appsettings.{Environment}.json` → user-secrets (dev) → biến môi trường (prod).
- Connection string `ConnectionStrings:Default` = `Data Source=App_Data/mapcheckpt.db;Foreign Keys=True` (không phải secret, để trong appsettings.json).
- Secret khác (API key bản đồ…) → `dotnet user-secrets set "<Key>" "***"`; không phơi key backend ra client.
- Static assets qua `MapStaticAssets()` + `.WithStaticAssets()`.

## Cạm bẫy đã cắn
- _(chưa có — thêm khi gặp: triệu chứng → nguyên nhân → cách tránh)_

## Cạm bẫy SQLite cần nhớ
- Khoá ngoại tắt mặc định → bật bằng `Foreign Keys=True` trong connection string.
- Ghi đồng thời bị `database is locked` → bật `PRAGMA journal_mode=WAL` một lần lúc khởi tạo.
- Đường dẫn tương đối tính theo thư mục chạy → dựng tuyệt đối từ `ContentRootPath`.
- `dotnet watch` đang giữ file DB → dừng app trước khi xoá/thay file .db.

## Lệnh hay dùng
- Build: `dotnet build -v q -clp:ErrorsOnly`
- Chạy watch: xem core.md.
- CLI: `sqlite3 App_Data/mapcheckpt.db` (chỉ SELECT khi chưa hỏi).

## Deploy & SSH
- Chưa có máy deploy. Khi có: SSH key (`ssh -i ~/.ssh/<key> user@host`), rule trong `.claude/settings.local.json`, ghi máy vào auto-memory. File .db production không bị ghi đè khi deploy.
