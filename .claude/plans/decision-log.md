# Decision log
Dòng: **ngày — quyết định — lý do — hệ quả**. Mới nhất ở trên.

- **2026-12-07 — Lớp nền bản đồ: OSM (mặc định) + vệ tinh Esri World Imagery + lớp nhãn Esri** — vệ tinh cần cho xem địa thế; đã thử CARTO Voyager @2x nhưng CARTO nay bắt buộc API key → bỏ — Esri cần giấy phép ArcGIS khi thương mại → rà lại trước khi phát hành; muốn bản đồ nét trên HiDPI cần nhà cung cấp có key (MapTiler/Mapbox/CARTO) → ADR mới.
- **2026-12-07 — Bản đồ: Leaflet 1.9.4 + tile OpenStreetMap, nạp từ CDN unpkg (có SRI)** — người dùng chọn; miễn phí, không API key — tuân thủ tile usage policy của OSM (lưu lượng lớn phải đổi nhà cung cấp tile); không phụ thuộc NuGet; mất mạng tới CDN thì trang báo lỗi.
- **2026-12-07 — DB: SQLite** — người dùng chọn; nhẹ, không cần server — file `App_Data/mapcheckpt.db` gitignore; ghi đồng thời hạn chế (bật WAL); migration SQL thủ công up/down.
- **2026-12-07 — Stack: ASP.NET Core MVC .NET 10 + Razor + Bootstrap 5** — sẵn từ template — đổi stack phải có ADR mới.
