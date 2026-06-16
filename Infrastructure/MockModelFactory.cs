using System.Collections;
using System.Reflection;
using Microsoft.AspNetCore.Mvc;
using WJW_DTO;
using WJW_DTO.DTO.Common;
using WJW_EVS.DTO.Common;
using WJW_EVS.Entities;
using WJW_EVS.Entities.SYS;
using WJW_EVS.Infrastructure;
using WJW_EVS.Models;
using WJW_EVS.Models.Common;
using WJW_EVS.Models.Home;
using WJW_EVS.Models.Reports;

namespace WJW_EVS.Infrastructure;

public sealed class MockModelFactory
{
    private static readonly Dictionary<string, Type> ModelTypes = BuildModelMap();

    public object Create(string formId)
    {
        if (!ModelTypes.TryGetValue(formId, out var type))
        {
            return new MockFormPropertyBase();
        }

        var model = Activator.CreateInstance(type) ?? new MockFormPropertyBase();
        Hydrate(model);
        return model;
    }

    private static void Hydrate(object model)
    {
        var type = model.GetType();
        foreach (var property in type.GetProperties(BindingFlags.Public | BindingFlags.Instance))
        {
            if (!property.CanWrite || property.GetIndexParameters().Length > 0)
            {
                continue;
            }

            if (property.PropertyType == typeof(string))
            {
                property.SetValue(model, string.Empty);
                continue;
            }

            if (typeof(IList).IsAssignableFrom(property.PropertyType) && property.PropertyType.IsGenericType)
            {
                if (property.GetValue(model) == null)
                {
                    property.SetValue(model, Activator.CreateInstance(property.PropertyType));
                }
                continue;
            }

            if (property.PropertyType.IsClass && property.PropertyType != typeof(string) && property.GetValue(model) == null)
            {
                property.SetValue(model, Activator.CreateInstance(property.PropertyType));
            }
        }

        if (model is MockFormPropertyBase form)
        {
            form.AUTH ??= new AuthInfo();
            form.AUTH.OADM ??= new WJW_DTO.Entities.Common.OADM();
            form.AUTH.ODIM ??= new WJW_DTO.Entities.Common.ODIM();
            form.AUTH.WJW_SYSUSERROLE ??= new List<WJW_SYSUSERROLE>
            {
                new() { ROLEGROUP = "EVSFIADMIN" },
            };
        }

        if (model is Dashboard dashboard)
        {
            dashboard.USERNM = "Mock User";
            dashboard.DASHBOARD_DATA ??= new DASHBOARD_DATA_Item();
            dashboard.DASHBOARD_CHART01 ??= new List<DASHBOARD_CHART01_Item>
            {
                new(),
            };
        }

        if (model is RequestBase requestBase)
        {
            requestBase.COMCD = "1000";
            requestBase.USERNM = "Mock User";
        }

        if (model is AuthResult authResult)
        {
            authResult.USERID = "mockuser";
            authResult.THEMECSS = "default";
            authResult.COMPANYCD = "1000";
        }

        if (model is ReportResModel report)
        {
            report.ExportFilePath = string.Empty;
            report.Report = new object();
        }
    }

    private static Dictionary<string, Type> BuildModelMap()
    {
        var map = new Dictionary<string, Type>(StringComparer.OrdinalIgnoreCase);
        var assemblies = new[] { typeof(MockFormPropertyBase).Assembly };

        foreach (var assembly in assemblies)
        {
            foreach (var type in assembly.GetTypes())
            {
                if (type.IsAbstract || type.IsInterface || !type.IsClass)
                {
                    continue;
                }

                if (type == typeof(MockFormPropertyBase) || type == typeof(AuthInfo) || type.Name.EndsWith("_Item") || type.Name.EndsWith("_Row"))
                {
                    continue;
                }

                map.TryAdd(type.Name, type);
            }
        }

        return map;
    }
}

public abstract class PreviewControllerBase : Controller
{
    protected readonly MockModelFactory ModelFactory;

    protected PreviewControllerBase(MockModelFactory modelFactory)
    {
        ModelFactory = modelFactory;
    }

    protected IActionResult PreviewIndex(string formId)
    {
        var model = ModelFactory.Create(formId);
        return View(formId, model);
    }
}
