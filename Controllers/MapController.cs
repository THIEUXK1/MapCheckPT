using MapCheckPT.Models;
using MapCheckPT.Services;
using Microsoft.AspNetCore.Mvc;

namespace MapCheckPT.Controllers;

public class MapController(IPlaceService placeService) : Controller
{
    public IActionResult Index()
    {
        return View();
    }

    [HttpGet]
    public async Task<IActionResult> Places(CancellationToken cancellationToken)
    {
        var places = await placeService.ListAsync(cancellationToken);
        return Json(ApiResult.Success(places));
    }

    // Nhận form-urlencoded/multipart: fetch gửi FormData; JS hỏng thì form submit thật (fallback) → redirect về /Map.
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> SavePlace([FromForm] SavePlaceRequest request, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            var message = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage).FirstOrDefault(m => !string.IsNullOrEmpty(m))
                ?? "Dữ liệu không hợp lệ.";
            return WantsJson() ? BadRequest(ApiResult.Fail(message)) : RedirectToAction(nameof(Index));
        }

        var place = await placeService.SaveAsync(request, cancellationToken);
        return WantsJson()
            ? Json(ApiResult.Success(place, "Đã lưu địa điểm."))
            : RedirectToAction(nameof(Index));
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeletePlace(long id, CancellationToken cancellationToken)
    {
        var deleted = await placeService.DeleteAsync(id, cancellationToken);
        if (!deleted)
        {
            return WantsJson() ? NotFound(ApiResult.Fail("Không tìm thấy địa điểm.")) : RedirectToAction(nameof(Index));
        }
        return WantsJson() ? Json(ApiResult.Success(message: "Đã xoá địa điểm.")) : RedirectToAction(nameof(Index));
    }

    private bool WantsJson() =>
        Request.Headers.Accept.Any(a => a?.Contains("application/json", StringComparison.OrdinalIgnoreCase) == true);
}
