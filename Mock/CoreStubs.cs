using System.Text.Json;

namespace WJW_EVS
{
    public static class CFL
    {
        public const string Session_USER_INFO = "Session_USER_INFO";
        public const string Session_AuthInfo = "Session_AuthInfo";

        public enum CompanyInfoType
        {
            COMPANY_NAME,
            SYSTEM_NAME,
            DISPLAY_SYSYEM_NAME,
        }

        public static T? SessionGet<T>(ISession session, string key)
        {
            var json = session.GetString(key);
            if (string.IsNullOrWhiteSpace(json))
            {
                return default;
            }

            try
            {
                return JsonSerializer.Deserialize<T>(json);
            }
            catch
            {
                return default;
            }
        }

        public static void SessionSet<T>(ISession session, string key, T value)
        {
            session.SetString(key, JsonSerializer.Serialize(value));
        }

        public static string GetConfig(string key) => key switch
        {
            "KR_TITLE" => "EVS Preview",
            "SYSTEM_TITLE" => "EVS Preview",
            _ => string.Empty,
        };

        public static string GetDefaultCompany() => "1000";

        public static string GetCompanyConfig(string companyCode, CompanyInfoType type, HttpContext? context = null)
        {
            return type switch
            {
                CompanyInfoType.COMPANY_NAME => "Mock Company",
                CompanyInfoType.SYSTEM_NAME => "EVS",
                CompanyInfoType.DISPLAY_SYSYEM_NAME => "Y",
                _ => string.Empty,
            };
        }

        public const string Interface_Param_SeparateChar = "|";
        public const string _Default_AUTHGBN = "01";
        public const string _INSERTST = "I";
        public const string _UPDATEST = "U";
        public const string DateFormat = "yyyy-MM-dd";
        public const double NumericMinValue = -999999999999;
        public const double NumericMaxValue = 999999999999;
        public const int Popup_Width = 900;
        public const int Popup_Height = 700;
        public const int Popup_MinWidth = 600;
        public const int Popup_MinHeight = 400;
        public const int Popup_Col_MinWidth = 80;

        public static string GetLANG(string code, string fallback) => fallback;

        public static object? GetSiteConnect() => null;
    }

    public class LoginResult
    {
        public string? COMPANYNM { get; set; }
        public string? USERNM { get; set; }
        public string? USERID { get; set; }
        public string? COMPANYCD { get; set; }
    }
}

namespace WJS_EVS
{
    public static class Common
    {
        public static string MapPath(string virtualPath)
        {
            var relative = virtualPath.TrimStart('~', '/').Replace('/', Path.DirectorySeparatorChar);
            return Path.Combine(Directory.GetCurrentDirectory(), relative);
        }
    }
}
