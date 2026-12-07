-- Đảo ngược 202612070500_create_places.up.sql — XOÁ TOÀN BỘ dữ liệu Places. Backup trước khi chạy.
DROP INDEX IF EXISTS IX_Places_IsDeleted;
DROP TABLE IF EXISTS Places;
DELETE FROM SchemaVersion WHERE Version = '202612070500_create_places';
