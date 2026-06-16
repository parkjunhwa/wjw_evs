using Microsoft.AspNetCore.Mvc.Razor;

namespace WJW_EVS.Infrastructure;

public sealed class ModuleViewLocationExpander : IViewLocationExpander
{
    private static readonly Dictionary<string, string> PrefixFolderMap = new(StringComparer.OrdinalIgnoreCase)
    {
        ["EVS_AD"] = "EVS_AD",
        ["EVS_FI"] = "EVS_FI",
        ["EVS_FA"] = "EVS_FA",
        ["EVS_BT"] = "EVS_BT",
        ["WJW_CM"] = "Common",
        ["WJW_FA"] = "Common",
        ["EVS_CM"] = "Common",
        ["HTO_CM"] = "Common",
        ["WJW_SY"] = "SYS",
    };

    public void PopulateValues(ViewLocationExpanderContext context)
    {
    }

    public IEnumerable<string> ExpandViewLocations(
        ViewLocationExpanderContext context,
        IEnumerable<string> viewLocations)
    {
        var controller = context.ControllerName;
        var viewName = context.ViewName;
        var folder = ResolveFolder(controller);

        if (!string.IsNullOrEmpty(folder))
        {
            var pageView = string.Equals(viewName, "Index", StringComparison.OrdinalIgnoreCase)
                ? controller
                : viewName;

            yield return $"/Views/{folder}/{pageView}.cshtml";
        }

        foreach (var location in viewLocations)
        {
            yield return location;
        }
    }

    internal static string? ResolveFolder(string controller)
    {
        foreach (var pair in PrefixFolderMap)
        {
            if (controller.StartsWith(pair.Key, StringComparison.OrdinalIgnoreCase))
            {
                return pair.Value;
            }
        }

        return controller switch
        {
            "Home" => "Home",
            "Account" => "Account",
            "Report" => "Report",
            _ => null
        };
    }
}
