#!/usr/bin/env python3
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
META = json.loads((ROOT / "tools/mock-metadata.json").read_text(encoding="utf-8"))

skip = {"Home", "Account", "Report", "Base", "Shared", "Error"}
forms = sorted(
    name
    for name in META["model_types"]
    if name not in {"AuthResult", "Dashboard", "ReportResModel", "RequestBase", "UserProfile", "OADM"}
)

lines = [
    "using Microsoft.AspNetCore.Mvc;",
    "using WJW_EVS.Infrastructure;",
    "",
    "namespace WJW_EVS.Controllers;",
    "",
    "public sealed class MockApiController : Controller",
    "{",
    "    [AcceptVerbs(\"GET\", \"POST\")]",
    "    [Route(\"{formId}/{action}\")]",
    "    public IActionResult CatchAll(string formId, string action) => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
    "",
    "    [AcceptVerbs(\"GET\", \"POST\")]",
    "    [Route(\"EVS_GWIF/{action}\")]",
    "    public IActionResult EvsGwif(string action) => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
    "",
    "    [AcceptVerbs(\"GET\", \"POST\")]",
    "    [Route(\"EVS_Common_Result/{action}\")]",
    "    public IActionResult EvsCommonResult(string action) => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
    "}",
    "",
]

for form in forms:
    lines.extend(
        [
            f"public class {form}Controller(MockModelFactory modelFactory) : PreviewControllerBase(modelFactory)",
            "{",
            f"    public IActionResult Index() => PreviewIndex(\"{form}\");",
            "",
            "    [AcceptVerbs(\"GET\", \"POST\")]",
            "    public IActionResult Get() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
            "",
            "    [AcceptVerbs(\"GET\", \"POST\")]",
            "    public IActionResult Post() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
            "",
            "    [AcceptVerbs(\"GET\", \"POST\")]",
            "    public IActionResult Copy() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
            "",
            "    [AcceptVerbs(\"GET\", \"POST\")]",
            "    public IActionResult Delete() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
            "",
            "    [AcceptVerbs(\"GET\", \"POST\")]",
            "    public IActionResult GetJson() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty, Data = Array.Empty<object>() });",
            "",
            "    [AcceptVerbs(\"GET\", \"POST\")]",
            "    public IActionResult GetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
            "",
            "    [AcceptVerbs(\"GET\", \"POST\")]",
            "    public IActionResult SetDetail() => Json(new { ResponseCode = string.Empty, ResponseMessage = string.Empty });",
            "}",
            "",
        ]
    )

(ROOT / "Controllers/GeneratedPreviewControllers.cs").write_text("\n".join(lines), encoding="utf-8")
print(f"Generated {len(forms)} preview controllers")
