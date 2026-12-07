using Microsoft.AspNetCore.Mvc;

namespace MapCheckPT.Controllers;

public class MapController : Controller
{
    public IActionResult Index()
    {
        return View();
    }
}
