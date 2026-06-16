using Microsoft.AspNetCore.Mvc;
using WJW_EVS.Infrastructure;

namespace WJW_EVS.Controllers;

public class HomeController(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => RedirectToAction(nameof(Main));

    public IActionResult Main()
    {
        var model = ModelFactory.Create("RequestBase");
        return View("Main", model);
    }

    public IActionResult Dashboard() => PreviewIndex("Dashboard");

    [HttpPost]
    public IActionResult Menu() => Json(Array.Empty<object>());

    public IActionResult SSO_Index() => PreviewIndex("AuthResult");

    public IActionResult ReLogin() => View();

    public IActionResult ExitLogin() => View();

    public IActionResult Error() => View();

    [HttpPost]
    public IActionResult ChangePassword() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class AccountController(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Login() => View();

    public IActionResult CompanyChange() => View();

    public IActionResult PasswordChange() => PreviewIndex("UserProfile");

    [HttpPost]
    public IActionResult Login([FromBody] object _) => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, RedirectUrl = "/Home/Main" });

    [HttpPost]
    public IActionResult GetPasswordInfo() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [HttpPost]
    public IActionResult ChangePassword() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [HttpPost]
    public IActionResult SetCompanyChange() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class ReportController(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("ReportResModel");
}

public class BaseController : Controller
{
    [HttpPost("/Base/GetPageTopInfo")]
    public IActionResult GetPageTopInfo([FromBody] object _) =>
        Json(new
        {
            ResponseCode = string.Empty,
            ResponseMessage = string.Empty,
            PageTopInfo = new
            {
                MENUNM = "Mock Menu",
                BTN_SEARCH = "Y",
                BTN_NEW = "Y",
                BTN_SAVE = "Y",
                BTN_DELETE = "Y",
                BTN_EXPORT = "Y",
                BTN_PRINT = "Y",
            },
        });
}
