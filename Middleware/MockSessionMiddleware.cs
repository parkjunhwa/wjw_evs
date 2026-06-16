using System.Text.Json;
using WJW_DTO;
using WJW_EVS.Models.Common;

namespace WJW_EVS.Middleware;

public sealed class MockSessionMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        if (context.Session.IsAvailable)
        {
            SeedSession(context.Session);
        }

        await next(context);
    }

    private static void SeedSession(ISession session)
    {
        if (session.GetString(CFL.Session_USER_INFO) == null)
        {
            var login = new LoginResult
            {
                COMPANYNM = "Mock Company",
                USERNM = "Mock User",
                USERID = "mockuser",
                COMPANYCD = "1000",
            };
            session.SetString(CFL.Session_USER_INFO, JsonSerializer.Serialize(login));
        }

        if (session.GetString(CFL.Session_AuthInfo) == null)
        {
            var auth = new AuthResult
            {
                USERID = "mockuser",
                THEMECSS = "default",
                COMPANYCD = "1000",
            };
            session.SetString(CFL.Session_AuthInfo, JsonSerializer.Serialize(auth));
        }
    }
}
