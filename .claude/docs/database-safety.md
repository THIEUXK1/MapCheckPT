# Database safety — SQLite

## Môi trường & chủ dữ liệu
| Môi trường | Vị trí | Chủ |
|---|---|---|
| Dev | `App_Data/mapcheckpt.db` (local) | dev |
| Production | chưa có | — |
- Không rõ đang trỏ file DB nào → coi là production.

## Quy tắc tuyệt đối
- Không chạy DROP/DELETE/UPDATE không WHERE, không xoá/ghi đè file `.db` — chỉ đề xuất, người dùng chạy.
- Mọi lệnh GHI vào production: hỏi từng lần, kể cả khi settings đã allow công cụ.
- Xoá dữ liệu nghiệp vụ = soft-delete (`IsDeleted`, `DeletedAt`).
- Bảng audit/log check-in: append-only, không UPDATE/DELETE.
- Thời gian: `TEXT` ISO-8601 UTC; đổi múi giờ ở View.
- Toạ độ: 2 cột `REAL` (`Lat`, `Lng`) + CHECK miền giá trị; chốt trong ADR.

## Migration up/down idempotent
- Mỗi thay đổi: `Database/Migrations/<yyyyMMddHHmm>_<tên>.up.sql` + `.down.sql`.
- Idempotent: `CREATE TABLE/INDEX IF NOT EXISTS`; `ADD COLUMN` không có IF NOT EXISTS → kiểm `pragma_table_info('<bảng>')` trước.
- Đổi kiểu/xoá cột: tạo bảng mới → copy → đổi tên, trong transaction, `PRAGMA foreign_keys=OFF` rồi bật lại + `PRAGMA foreign_key_check`.
- Ghi phiên bản đã chạy vào bảng `SchemaVersion`.
- `.down.sql` đảo ngược đúng `.up.sql`; thử cả hai trên bản sao DB dev.
- Sau migration: đối soát số hàng trước–sau.

## Truy vấn an toàn
- Tham số hoá 100%; tên cột động qua whitelist.
- UPDATE/DELETE luôn WHERE theo khoá; chạy SELECT COUNT cùng WHERE trước.
- Thao tác nhiều bước → transaction.
- Ghi có thể lặp (check-in) → UNIQUE constraint / idempotency key chống trùng.

## Đề xuất lệnh ghi phải kèm
- Lệnh chính xác · bảng · số hàng ảnh hưởng · cách rollback (`.down.sql`/bản sao).
- Backup trước khi ghi lớn: `sqlite3 App_Data/mapcheckpt.db ".backup App_Data/backup_<yyyyMMdd>.db"`.
