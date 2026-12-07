-- Địa điểm người dùng lưu từ menu chuột phải trên bản đồ.
-- Xoá = soft-delete (IsDeleted/DeletedAt); thời gian TEXT ISO-8601 UTC.
CREATE TABLE IF NOT EXISTS Places (
    Id        INTEGER PRIMARY KEY AUTOINCREMENT,
    Name      TEXT    NOT NULL CHECK (length(trim(Name)) BETWEEN 1 AND 100),
    Note      TEXT    NULL     CHECK (Note IS NULL OR length(Note) <= 500),
    Lat       REAL    NOT NULL CHECK (Lat BETWEEN -90 AND 90),
    Lng       REAL    NOT NULL CHECK (Lng BETWEEN -180 AND 180),
    CreatedAt TEXT    NOT NULL,
    IsDeleted INTEGER NOT NULL DEFAULT 0 CHECK (IsDeleted IN (0, 1)),
    DeletedAt TEXT    NULL
);

CREATE INDEX IF NOT EXISTS IX_Places_IsDeleted ON Places (IsDeleted);
