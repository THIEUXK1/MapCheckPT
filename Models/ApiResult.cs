namespace MapCheckPT.Models;

/// <summary>Định dạng JSON thống nhất cho AJAX: <c>{ ok, message?, data? }</c>.</summary>
public sealed record ApiResult(bool Ok, string? Message = null, object? Data = null)
{
    public static ApiResult Success(object? data = null, string? message = null) => new(true, message, data);
    public static ApiResult Fail(string message) => new(false, message);
}
