using MapCheckPT.Models;
using MapCheckPT.Repositories;

namespace MapCheckPT.Services;

public sealed class PlaceService(IPlaceRepository placeRepository, ILogger<PlaceService> logger) : IPlaceService
{
    public Task<IReadOnlyList<Place>> ListAsync(CancellationToken cancellationToken = default)
        => placeRepository.ListActiveAsync(cancellationToken);

    public async Task<Place> SaveAsync(SavePlaceRequest request, CancellationToken cancellationToken = default)
    {
        var name = request.Name?.Trim();
        if (string.IsNullOrEmpty(name))
        {
            throw new ArgumentException("Tên địa điểm trống.", nameof(request));
        }
        if (request.Lat is not double lat || request.Lng is not double lng)
        {
            throw new ArgumentException("Thiếu toạ độ.", nameof(request));
        }

        var note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();

        // Làm tròn 7 chữ số (~1 cm) — đủ chính xác, tránh lưu số thực dài vô nghĩa.
        var place = await placeRepository.AddAsync(name, note, Math.Round(lat, 7), Math.Round(lng, 7), cancellationToken);
        logger.LogInformation("Đã lưu địa điểm {PlaceId}", place.Id);
        return place;
    }

    public Task<bool> DeleteAsync(long id, CancellationToken cancellationToken = default)
        => placeRepository.SoftDeleteAsync(id, cancellationToken);
}
