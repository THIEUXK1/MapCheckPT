using MapCheckPT.Models;

namespace MapCheckPT.Services;

public interface IPlaceService
{
    Task<IReadOnlyList<Place>> ListAsync(CancellationToken cancellationToken = default);
    /// <summary>Request đã qua ModelState; service chuẩn hoá (trim, ghi chú rỗng → null) rồi lưu.</summary>
    Task<Place> SaveAsync(SavePlaceRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(long id, CancellationToken cancellationToken = default);
}
