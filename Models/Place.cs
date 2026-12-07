namespace MapCheckPT.Models;

/// <summary>Một dòng bảng Places (chỉ các cột cần đọc; bản ghi đã xoá mềm không được nạp).</summary>
public sealed class Place
{
    public long Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string? Note { get; init; }
    public double Lat { get; init; }
    public double Lng { get; init; }
    /// <summary>ISO-8601 UTC.</summary>
    public string CreatedAt { get; init; } = string.Empty;
}
