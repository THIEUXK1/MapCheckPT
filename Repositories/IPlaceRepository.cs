using MapCheckPT.Models;

namespace MapCheckPT.Repositories;

public interface IPlaceRepository
{
    Task<IReadOnlyList<Place>> ListActiveAsync(CancellationToken cancellationToken = default);
    Task<Place> AddAsync(string name, string? note, double lat, double lng, CancellationToken cancellationToken = default);
    /// <summary>Xoá mềm; trả false nếu không có bản ghi đang hoạt động với Id này.</summary>
    Task<bool> SoftDeleteAsync(long id, CancellationToken cancellationToken = default);
}
