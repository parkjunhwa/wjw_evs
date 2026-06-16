using Microsoft.AspNetCore.Mvc;
using WJW_EVS.Infrastructure;

namespace WJW_EVS.Controllers;

public sealed class MockApiController : Controller
{
    [AcceptVerbs("GET", "POST")]
    [Route("{formId}/{action}")]
    public IActionResult CatchAll(string formId, string action) => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    [Route("EVS_GWIF/{action}")]
    public IActionResult EvsGwif(string action) => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    [Route("EVS_Common_Result/{action}")]
    public IActionResult EvsCommonResult(string action) => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0010Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0010");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0020Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0020");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0030Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0030");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0031Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0031");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0040Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0040");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0041Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0041");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0050Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0050");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0051Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0051");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0060Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0060");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0061Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0061");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0070Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0070");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0071Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0071");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0100Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0100");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0200Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0200");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_AD0201Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_AD0201");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_BT0030Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_BT0030");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_BT0040Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_BT0040");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_BT0050Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_BT0050");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_BT0051Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_BT0051");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_BT0060_HTOController(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_BT0060_HTO");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_BT0061_HTOController(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_BT0061_HTO");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_CM0011Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_CM0011");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_CM0012Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_CM0012");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0010Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0010");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0011Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0011");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0020Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0020");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0030Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0030");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0031Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0031");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0040Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0040");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0041Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0041");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0050Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0050");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0051Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0051");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0060Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0060");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0061Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0061");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0100Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0100");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0110Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0110");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FA0120Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FA0120");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0010Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0010");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0011Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0011");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0020Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0020");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0021Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0021");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0022Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0022");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0023Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0023");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0024Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0024");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0025Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0025");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0026Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0026");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0030Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0030");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0031Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0031");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0040Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0040");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0041Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0041");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0043Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0043");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0050Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0050");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0051Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0051");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0060Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0060");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0080Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0080");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0090Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0090");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0091Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0091");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0092Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0092");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class EVS_FI0100Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("EVS_FI0100");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class HTO_CM0100Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("HTO_CM0100");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class HTO_CM0110Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("HTO_CM0110");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class HTO_CM0150Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("HTO_CM0150");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0010Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0010");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0020Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0020");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0030Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0030");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0040Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0040");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0050Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0050");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0060Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0060");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0070Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0070");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0080Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0080");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0090Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0090");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0100Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0100");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0110Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0110");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0120Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0120");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0130Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0130");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_CM0140Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_CM0140");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_FA0010Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_FA0010");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_FA0011Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_FA0011");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0010Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0010");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0011Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0011");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0020Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0020");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0030Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0030");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0031Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0031");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0040Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0040");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0041Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0041");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0050Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0050");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0051Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0051");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0060Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0060");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0061Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0061");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0070Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0070");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0071Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0071");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0080Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0080");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0081Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0081");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0090Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0090");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0100Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0100");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}

public class WJW_SY0101Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)
{
    public IActionResult Index() => PreviewIndex("WJW_SY0101");

    [AcceptVerbs("GET", "POST")]
    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });

    [AcceptVerbs("GET", "POST")]
    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });

    [AcceptVerbs("GET", "POST")]
    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });
}
