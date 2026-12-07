# Context memory (đọc đầu mỗi task, ≤ 3 KB)

## Đang làm
- Vừa dựng khung `.claude/`. App vẫn là template MVC mặc định.

## Blockers
- Chưa chốt cách truy cập SQLite (Microsoft.Data.Sqlite+Dapper vs EF Core).
- (đã chốt) Bản đồ: Leaflet + OSM qua CDN.

## 5 quyết định gần nhất
1. 2026-12-07 — DB dùng SQLite (`App_Data/mapcheckpt.db`) — xem decision-log.
2. 2026-12-07 — Stack ASP.NET Core MVC .NET 10 giữ nguyên từ template.

## Ghi chú phiên sau
- Bước tiếp: chốt 2 blocker trên (gọi `system-architect`), ghi ADR, rồi lập `00-master-plan.md`.
