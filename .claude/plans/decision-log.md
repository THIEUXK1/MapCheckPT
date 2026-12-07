# Decision log
Dòng: **ngày — quyết định — lý do — hệ quả**. Mới nhất ở trên.

- **2026-12-07 — Truy cập SQLite: Microsoft.Data.Sqlite 10.0.15 + Dapper 2.1.100 (không EF Core)** — người dùng chọn; SQL tay tham số hoá, khớp quy ước migration `*.up.sql`/`*.down.sql` — `DatabaseMigrator` chạy các `.up.sql` chưa có trong `SchemaVersion` lúc khởi động, bật WAL; `.down.sql` chỉ chạy tay; đường dẫn DB ở `Database:Path` (tương đối ContentRoot). Bảng đầu tiên: `Places` (tên, ghi chú, Lat/Lng REAL có CHECK, CreatedAt UTC, soft-delete). Chưa có xác thực → ai mở trang cũng lưu/xoá được (vùng xám, cần chốt trước production).
- **2026-12-07 — Phong thủy trên bản đồ: tính hoàn toàn phía client (wwwroot/js/fengshui.js)** — la bàn 24 sơn + Bát trạch theo năm âm lịch/giới tính; không lưu năm sinh/giới tính — không cần server/DB; người dùng tự quy đổi năm âm lịch (sinh trước Tết → năm trước).

- **2026-12-07 — Leaflet 1.9.4 tự host tại `wwwroot/lib/leaflet/` (thay CDN unpkg)** — trang bản đồ tải nhanh hơn (bỏ 1 kết nối ngoài ~0,3–0,5 s lần đầu), chạy được khi mạng chặn CDN — file chép nguyên bản từ unpkg, đã đối chiếu SHA-256 trùng SRI cũ; không sửa tay; nâng cấp = chép bản mới + ADR mới; kèm LICENSE (BSD-2).
- **2026-12-07 — Lớp nền mặc định: Stadia Maps osm_bright (@2x); Esri đường phố/vệ tinh + OSM làm lớp phụ; service worker cache ô 30 ngày** — mạng nội bộ chặn tile.openstreetmap.org, CARTO trả ảnh watermark, Esri thiếu dữ liệu >z17 ở nông thôn VN — Stadia miễn phí trên localhost; production phải đăng ký tài khoản + khai báo tên miền (thương mại cần gói trả phí).

- **2026-12-07 — Lớp nền bản đồ: OSM (mặc định) + vệ tinh Esri World Imagery + lớp nhãn Esri** — vệ tinh cần cho xem địa thế; đã thử CARTO Voyager @2x nhưng CARTO nay bắt buộc API key → bỏ — Esri cần giấy phép ArcGIS khi thương mại → rà lại trước khi phát hành; muốn bản đồ nét trên HiDPI cần nhà cung cấp có key (MapTiler/Mapbox/CARTO) → ADR mới.
- **2026-12-07 — Bản đồ: Leaflet 1.9.4 + tile OpenStreetMap, nạp từ CDN unpkg (có SRI)** — người dùng chọn; miễn phí, không API key — tuân thủ tile usage policy của OSM (lưu lượng lớn phải đổi nhà cung cấp tile); không phụ thuộc NuGet; mất mạng tới CDN thì trang báo lỗi.
- **2026-12-07 — DB: SQLite** — người dùng chọn; nhẹ, không cần server — file `App_Data/mapcheckpt.db` gitignore; ghi đồng thời hạn chế (bật WAL); migration SQL thủ công up/down.
- **2026-12-07 — Stack: ASP.NET Core MVC .NET 10 + Razor + Bootstrap 5** — sẵn từ template — đổi stack phải có ADR mới.
