using Dapper;

namespace MapCheckPT.Helpers;

/// <summary>
/// Chạy các script <c>Database/Migrations/*.up.sql</c> chưa có trong bảng SchemaVersion, theo thứ tự tên file.
/// Chỉ chạy chiều up; chiều down do người chạy tay (xem docs/database-safety.md).
/// </summary>
public sealed class DatabaseMigrator(IDbConnectionFactory connectionFactory, ILogger<DatabaseMigrator> logger)
{
    private const string UpSuffix = ".up.sql";

    public async Task MigrateAsync(CancellationToken cancellationToken = default)
    {
        var folder = Path.Combine(AppContext.BaseDirectory, "Database", "Migrations");
        var scripts = Directory.Exists(folder)
            ? Directory.GetFiles(folder, "*" + UpSuffix).OrderBy(Path.GetFileName, StringComparer.Ordinal).ToList()
            : [];

        await using var connection = await connectionFactory.OpenAsync(cancellationToken);

        // WAL: đọc không chặn ghi, tránh "database is locked". Cài một lần, lưu trong file DB.
        await connection.ExecuteAsync("PRAGMA journal_mode=WAL;");
        await connection.ExecuteAsync("""
            CREATE TABLE IF NOT EXISTS SchemaVersion (
                Version   TEXT NOT NULL PRIMARY KEY,
                AppliedAt TEXT NOT NULL
            );
            """);

        var applied = (await connection.QueryAsync<string>("SELECT Version FROM SchemaVersion;")).ToHashSet(StringComparer.Ordinal);

        foreach (var script in scripts)
        {
            var fileName = Path.GetFileName(script);
            var version = fileName[..^UpSuffix.Length];
            if (applied.Contains(version))
            {
                continue;
            }

            var sql = await File.ReadAllTextAsync(script, cancellationToken);
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await connection.ExecuteAsync(sql, transaction: transaction);
            await connection.ExecuteAsync(
                "INSERT INTO SchemaVersion (Version, AppliedAt) VALUES (@Version, @AppliedAt);",
                new { Version = version, AppliedAt = DateTime.UtcNow.ToString("O") },
                transaction);
            await transaction.CommitAsync(cancellationToken);

            logger.LogInformation("Đã chạy migration {Version}", version);
        }
    }
}
