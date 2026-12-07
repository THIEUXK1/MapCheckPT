using System.Data.Common;

namespace MapCheckPT.Helpers;

public interface IDbConnectionFactory
{
    /// <summary>Mở một connection mới (ngắn hạn) — người gọi phải dispose.</summary>
    Task<DbConnection> OpenAsync(CancellationToken cancellationToken = default);
}
