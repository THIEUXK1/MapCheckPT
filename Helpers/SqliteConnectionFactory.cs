using System.Data.Common;
using Microsoft.Data.Sqlite;

namespace MapCheckPT.Helpers;

public sealed class SqliteConnectionFactory : IDbConnectionFactory
{
    private readonly string _connectionString;

    public SqliteConnectionFactory(IConfiguration configuration, IWebHostEnvironment environment)
    {
        var relativePath = configuration["Database:Path"];
        if (string.IsNullOrWhiteSpace(relativePath))
        {
            throw new InvalidOperationException("Thiếu cấu hình 'Database:Path'.");
        }

        // Đường dẫn tương đối tính từ ContentRoot (không phụ thuộc thư mục đang chạy lệnh).
        var fullPath = Path.GetFullPath(Path.Combine(environment.ContentRootPath, relativePath));
        var directory = Path.GetDirectoryName(fullPath);
        if (!string.IsNullOrEmpty(directory))
        {
            Directory.CreateDirectory(directory);
        }

        _connectionString = new SqliteConnectionStringBuilder
        {
            DataSource = fullPath,
            Mode = SqliteOpenMode.ReadWriteCreate,
            ForeignKeys = true,
            Pooling = true
        }.ToString();
    }

    public async Task<DbConnection> OpenAsync(CancellationToken cancellationToken = default)
    {
        var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        return connection;
    }
}
