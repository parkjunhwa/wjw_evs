using Microsoft.AspNetCore.Html;
using Microsoft.AspNetCore.Mvc.Rendering;

namespace DevExpress.AspNetCore;

public sealed class DevExpressBuilder(IHtmlHelper htmlHelper)
{
    public WebDocumentViewerBuilder WebDocumentViewer(string name) => new(htmlHelper, name);
}

public sealed class WebDocumentViewerBuilder(IHtmlHelper htmlHelper, string name)
{
    public WebDocumentViewerBuilder Height(string height) => this;

    public IHtmlContent Bind(object? report) =>
        new HtmlString("<div class=\"mock-report-viewer\">Report preview is not available in mock mode.</div>");
}

public static class DevExpressHtmlHelperExtensions
{
    public static DevExpressBuilder DevExpress(this IHtmlHelper htmlHelper) => new(htmlHelper);
}
