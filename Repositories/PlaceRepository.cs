using Dapper;
using MapCheckPT.Helpers;
using MapCheckPT.Models;

namespace MapCheckPT.Repositories;

public sealed class PlaceRepository(IDbConnectionFactory connectionFactory) : IPlaceRepository
{
    public async Task<IReadOnlyList<Place>> ListActiveAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = await connectionFactory.OpenAsync(cancellationToken);
        var rows = await connection.QueryAsync<Place>(new CommandDefinition("""
            SELECT Id, Name, Note, Lat, Lng, CreatedAt
            FROM Places
            WHERE IsDeleted = 0
            ORDER BY Id DESC
            LIMIT 2000;
            """, cancellationToken: cancellationToken));
        return rows.AsList();
    }

    public async Task<Place> AddAsync(string name, string? note, double lat, double lng, CancellationToken cancellationToken = default)
    {
        var createdAt = DateTime.UtcNow.ToString("O");
        await using var connection = await connectionFactory.OpenAsync(cancellationToken);
        var id = await connection.ExecuteScalarAsync<long>(new CommandDefinition("""
            INSERT INTO Places (Name, Note, Lat, Lng, CreatedAt)
            VALUES (@Name, @Note, @Lat, @Lng, @CreatedAt)
            RETURNING Id;
            """, new { Name = name, Note = note, Lat = lat, Lng = lng, CreatedAt = createdAt }, cancellationToken: cancellationToken));

        return new Place { Id = id, Name = name, Note = note, Lat = lat, Lng = lng, CreatedAt = createdAt };
    }

    public async Task<bool> SoftDeleteAsync(long id, CancellationToken cancellationToken = default)
    {
        await using var connection = await connectionFactory.OpenAsync(cancellationToken);
        var affected = await connection.ExecuteAsync(new CommandDefinition("""
            UPDATE Places
            SET IsDeleted = 1, DeletedAt = @DeletedAt
            WHERE Id = @Id AND IsDeleted = 0;
            """, new { Id = id, DeletedAt = DateTime.UtcNow.ToString("O") }, cancellationToken: cancellationToken));
        return affected == 1;
    }
}
