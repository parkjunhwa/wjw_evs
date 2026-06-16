#!/usr/bin/env python3
"""Generate mock C# types required for Razor view compilation."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
META = json.loads((ROOT / "tools/mock-metadata.json").read_text(encoding="utf-8"))
OUT = ROOT / "Mock/Generated"

MODEL_NS = {
    "AuthResult": "WJW_DTO",
    "RequestBase": "WJW_EVS",
    "UserProfile": "WJW_EVS.Models.Common",
    "Dashboard": "WJW_EVS.Models.Home",
    "ReportResModel": "WJW_EVS.Models.Reports",
    "OADM": "WJW_DTO.Entities.Common",
}

for name in META["model_types"]:
    if name in MODEL_NS:
        continue
    if name.startswith("WJW_CM") or name.startswith("WJW_FA"):
        MODEL_NS[name] = "WJW_DTO.DTO.Common"
    elif name.startswith("WJW_SY"):
        MODEL_NS[name] = "WJW_EVS.Entities.SYS"
    elif name.startswith("HTO_CM") or name.startswith("EVS_CM"):
        MODEL_NS[name] = "WJW_EVS.DTO.Common"
    else:
        MODEL_NS[name] = "WJW_EVS.Models"


def write(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def csharp_type(name: str) -> str:
    if name in META.get("bool_model_props", []) or re.match(r"^b[A-Z]", name):
        return "bool"
    lower = name.lower()
    if lower.endswith("dt") or (lower.startswith("con") and "dt" in lower):
        return "DateTime?"
    if any(x in lower for x in ("cnt", "amt", "qty", "rate")):
        return "decimal?"
    if lower.endswith("yn") or lower.endswith("active"):
        return "bool"
    return "string?"


def infer_entity_subprops(entity_name: str) -> set[str]:
    props: set[str] = set()
    pattern = rf"For\(m => m\.{re.escape(entity_name)}\.([A-Za-z0-9_]+)"
    for cshtml in (ROOT / "Views").rglob("*.cshtml"):
        text = cshtml.read_text(encoding="utf-8", errors="ignore")
        props.update(re.findall(pattern, text))
    return props


def infer_grid_props(grid_name: str) -> set[str]:
    props = {"ROWNB", "GRPNO", "CODE"}
    for cshtml in (ROOT / "Views").rglob("*.cshtml"):
        text = cshtml.read_text(encoding="utf-8", errors="ignore")
        if grid_name not in text:
            continue
        props.update(re.findall(rf"DataGrid<{re.escape(grid_name)}>\(\)[\s\S]{{0,12000}}?AddFor\(m => m\.([A-Za-z0-9_]+)", text))
        props.update(re.findall(r'\.DataField\("([A-Za-z0-9_]+)"\)', text))
    props.update(infer_entity_subprops(grid_name))
    return props


def collect_list_item_types() -> set[str]:
    manual = {
        "DASHBOARD_CHART01_Item",
        "DASHBOARD_DATA_Item",
        "DASHBOARD_APPOINT_CALENDAR_Item",
    }
    items: set[str] = {g for g in META["grid_types"] if g not in manual}
    for props in META["list_props_by_type"].values():
        for prop, item in props:
            if prop.endswith("_LIST"):
                items.add("SelectListItem")
            else:
                items.add(item)
    for singles in META.get("single_object_props_by_type", {}).values():
        items.update(singles)
    items.update(
        {
            "DASHBOARD_CHART01_Item",
            "DASHBOARD_DATA_Item",
            "DASHBOARD_APPOINT_CALENDAR_Item",
        }
    )
    items.discard("AuthInfo")
    items.discard("SelectListItem")
    return items


def gen_entities() -> None:
    write(
        OUT / "Entities.generated.cs",
        """
namespace WJW_DTO.Entities.Common
{
    public class OADM
    {
        public string? DALIGN_TEXT { get; set; } = "left";
        public string? DALIGN_DATE { get; set; } = "left";
        public string? DALIGN_SUM { get; set; } = "left";
        public string? DALIGN_CODE { get; set; } = "left";
        public string? DALIGN_NUMBER { get; set; } = "right";
        public string? DALIGN_PERCENT { get; set; } = "right";
        public string? DALIGN_PRICE { get; set; } = "right";
        public string? DALIGN_QTY { get; set; } = "right";
        public string? FORMAT_SUM { get; set; } = "#,##0";
        public string? FORMAT_NUMBER { get; set; } = "#,##0";
        public string? FORMAT_PERCENT { get; set; } = "#,##0.##";
        public string? FORMAT_PRICE { get; set; } = "#,##0";
        public string? FORMAT_QTY { get; set; } = "#,##0";
        public string? FORMAT_RATE { get; set; } = "#,##0.##";
        public string? FORMAT_MEASURE { get; set; } = "#,##0.##";
        public string? DATE_FORMAT { get; set; } = "yyyy-MM-dd";
    }

    public class ODIM
    {
        public bool DIM1ACTIVE { get; set; } = true;
        public bool DIM2ACTIVE { get; set; } = true;
        public bool DIM3ACTIVE { get; set; } = true;
        public bool DIM4ACTIVE { get; set; } = true;
        public bool DIM5ACTIVE { get; set; } = true;
        public string? DIM1DESC { get; set; } = "DIM1";
        public string? DIM2DESC { get; set; } = "DIM2";
        public string? DIM3DESC { get; set; } = "DIM3";
        public string? DIM4DESC { get; set; } = "DIM4";
        public string? DIM5DESC { get; set; } = "DIM5";
    }
}

namespace WJW_EVS.Entities
{
    public class SelectListItem
    {
        public string? Value { get; set; }
        public string? Text { get; set; }
        public bool Selected { get; set; }
    }

    public partial class WJS_SBT01M
    {
        public string? SBTCD { get; set; }
        public string? SBTNM { get; set; }
    }

    public class WJW_SYSUSERROLE
    {
        public string? ROLEGROUP { get; set; }
    }

    public partial class AuthInfo
    {
        public WJW_DTO.Entities.Common.OADM? OADM { get; set; } = new();
        public WJW_DTO.Entities.Common.ODIM? ODIM { get; set; } = new();
        public List<WJW_SYSUSERROLE> WJW_SYSUSERROLE { get; set; } = new();
        public WJS_SBT01M? WJS_SBT01M { get; set; } = new();
        public string? DBMS { get; set; } = "MSSQL";
    }

    public class WJW_SYSCOM_FIELD_H : GridRowBase
    {
        public string? FIELDID { get; set; }
        public string? FIELDNM { get; set; }
        public string? FIELDTYPE { get; set; }
    }

    public class WJW_SYSCOM_FIELD_L : GridRowBase
    {
        public string? FIELDID { get; set; }
        public string? FIELDNM { get; set; }
        public string? FIELDTYPE { get; set; }
    }
}
""".strip()
        + "\n",
    )


def gen_grid_types() -> None:
    addfor_props = set()
    for cshtml in (ROOT / "Views").rglob("*.cshtml"):
        text = cshtml.read_text(encoding="utf-8", errors="ignore")
        addfor_props.update(re.findall(r"AddFor\(m => m\.([A-Za-z0-9_]+)", text))
        addfor_props.update(re.findall(r"(?:data|cd|item|row)\.([A-Z][A-Za-z0-9_]*)", text))

    lines = [
        "namespace WJW_EVS.Entities",
        "{",
        "public abstract class GridRowBase",
        "{",
    ]
    for prop in sorted(addfor_props):
        typ = "int?" if prop == "ROWNB" else "string?"
        if any(x in prop for x in ("AMT", "CNT", "QTY", "RATE")):
            typ = "decimal?"
        if prop.endswith("YN") or prop.endswith("ACTIVE"):
            typ = "bool"
        lines.append(f"    public {typ} {prop} {{ get; set; }}")
    lines.append("}")
    manual_dashboard = {
        "DASHBOARD_CHART01_Item",
        "DASHBOARD_DATA_Item",
        "DASHBOARD_APPOINT_CALENDAR_Item",
    }
    manual_entity_types = {
        "WJW_SYSCOM_FIELD_H",
        "WJW_SYSCOM_FIELD_L",
    }

    for grid in sorted(collect_list_item_types()):
        if grid in manual_dashboard or grid.startswith("DASHBOARD_") or grid in manual_entity_types:
            continue
        extra_props = set(infer_grid_props(grid)) - set(addfor_props)
        lines.append(f"public class {grid} : GridRowBase")
        lines.append("{")
        for prop in sorted(extra_props):
            typ = csharp_type(prop)
            if prop == "ROWNB":
                typ = "int?"
            lines.append(f"    public {typ} {prop} {{ get; set; }}")
        lines.append("}")

    lines.extend(
        [
            "public class DASHBOARD_CHART01_Item",
            "{",
            "    public decimal? FIICNT { get; set; } = 0;",
            "    public decimal? FIECNT { get; set; } = 0;",
            "    public decimal? MMICNT { get; set; } = 0;",
            "    public decimal? MMECNT { get; set; } = 0;",
            "    public decimal? ETCICNT { get; set; } = 0;",
            "    public decimal? ETCECNT { get; set; } = 0;",
            "}",
            "public class DASHBOARD_DATA_Item",
            "{",
            "    public string? DDAY { get; set; } = \"30D\";",
            "    public string? CLOSEMONTH { get; set; } = \"2025-06\";",
            "    public string? TITLE { get; set; } = \"공지\";",
            "    public string? CONTENTS { get; set; } = \"\";",
            "    public decimal? CARD_P { get; set; } = 0;",
            "    public decimal? CARD_C { get; set; } = 0;",
            "    public decimal? TAX_P { get; set; } = 0;",
            "    public decimal? TAX_C { get; set; } = 0;",
            "    public decimal? ETC_P { get; set; } = 0;",
            "    public decimal? ETC_C { get; set; } = 0;",
            "    public decimal? USEAMT { get; set; } = 0;",
            "    public decimal? NOTREG { get; set; } = 0;",
            "    public decimal? REG { get; set; } = 0;",
            "    public List<CARLIST> CARDLIST { get; set; } = new();",
            "    public List<CARLIST> CARDLISTEN { get; set; } = new();",
            "    public List<CARLIST> FALISTEN { get; set; } = new();",
            "}",
            "public class DASHBOARD_APPOINT_CALENDAR_Item",
            "{",
            "    public string? Title { get; set; }",
            "    public DateTime? StartDate { get; set; }",
            "}",
        ]
    )

    lines.append("}")
    write(OUT / "GridEntities.generated.cs", "\n".join(lines) + "\n")


def gen_form_properties() -> None:
    props = sorted(set(META["for_props"]) | set(META["all_model_props"]))
    reserved = {"AUTH", "Report", "UserProfile", "ReportResModel", "ResponseCode", "ResponseMessage", "HEADER", "EVS_Common_Column"}
    list_props_all = {p for lists in META["list_props_by_type"].values() for p, _ in lists}
    single_props_all = {p for singles in META.get("single_object_props_by_type", {}).values() for p in singles}
    scalar = sorted(
        {
            p
            for p in props
            if p not in reserved
            and p not in list_props_all
            and p not in single_props_all
            and not p.endswith("_LIST")
            and not p.startswith("DASHBOARD_")
            and "GRID" not in p
            and not p.startswith("WJS_")
            and not p.startswith("WJW_")
            and not p.startswith("EVS_")
        }
    )

    lines = [
        "namespace WJW_EVS.Models",
        "{",
        "    public partial class MockFormPropertyBase",
        "    {",
        "        public string? ResponseCode { get; set; }",
        "        public string? ResponseMessage { get; set; }",
        "        public WJW_EVS.Entities.AuthInfo? AUTH { get; set; } = new();",
    ]
    for prop in scalar:
        lines.append(f"        public {csharp_type(prop)} {prop} {{ get; set; }}")
    lines.extend(["    }", "}"])
    write(OUT / "FormProperties.generated.cs", "\n".join(lines) + "\n")


def entity_ref(item: str) -> str:
    if item == "SelectListItem":
        return "WJW_EVS.Entities.SelectListItem"
    return f"WJW_EVS.Entities.{item}"


def gen_page_models() -> None:
    grouped: dict[str, list[str]] = {}

    def add(ns: str, body: str) -> None:
        grouped.setdefault(ns, []).append(body)

    add(
        "WJW_DTO",
        """
    public partial class AuthResult
    {
        public string? USERID { get; set; } = "mockuser";
        public string? THEMECSS { get; set; } = "default";
        public string? COMPANYCD { get; set; } = "1000";
        public string? USER_COMP { get; set; } = "1000";
    }
""",
    )

    add(
        "WJW_EVS",
        """
    public class RequestBase : WJW_EVS.Models.MockFormPropertyBase
    {
        public string? COMCD { get; set; } = "1000";
        public string? USERNM { get; set; } = "Mock User";
    }
""",
    )

    add(
        "WJW_EVS.Models.Common",
        """
    public partial class UserProfile : WJW_EVS.Models.MockFormPropertyBase
    {
        public string? MENUID { get; set; }
        public string? MENUNM { get; set; }
        public string? MENUURL { get; set; }
    }
""",
    )

    add(
        "WJW_EVS.Models.Reports",
        """
    public class ReportResModel : WJW_EVS.Models.MockFormPropertyBase
    {
        public object? Report { get; set; }
        public string? ExportFilePath { get; set; }
    }
""",
    )

    add(
        "WJW_EVS.Models.Home",
        """
    public class Dashboard : WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.DASHBOARD_CHART01_Item> DASHBOARD_CHART01 { get; set; } = new();
        public WJW_EVS.Entities.DASHBOARD_DATA_Item DASHBOARD_DATA { get; set; } = new();
        public List<WJW_EVS.Entities.DASHBOARD_APPOINT_CALENDAR_Item> DASHBOARD_APPOINT_CALENDAR { get; set; } = new();
        public string? USERNM { get; set; }
    }
""",
    )

    for model in sorted(META["model_types"]):
        if model in {
            "AuthResult",
            "Dashboard",
            "ReportResModel",
            "RequestBase",
            "UserProfile",
            "OADM",
        }:
            continue

        ns = MODEL_NS[model]
        lists = [] if model == "Dashboard" else META["list_props_by_type"].get(model, [])
        singles = set(META.get("single_object_props_by_type", {}).get(model, []))
        props: list[str] = []
        declared: set[str] = set()

        for prop in sorted(singles):
            if prop in declared or prop == "AUTH":
                continue
            declared.add(prop)
            item = prop
            for list_prop, list_item in lists:
                if list_prop == prop:
                    item = list_item
                    break
            props.append(f"        public {entity_ref(item)} {prop} {{ get; set; }} = new();")

        for prop, item in lists:
            if prop in declared or prop == "AUTH" or prop in singles:
                continue
            declared.add(prop)
            props.append(f"        public List<{entity_ref(item)}> {prop} {{ get; set; }} = new();")

        body = [f"    public class {model} : global::WJW_EVS.Models.MockFormPropertyBase", "    {"]
        body.extend(props)
        body.append("    }")
        add(ns, "\n".join(body))

    for ns, bodies in grouped.items():
        content = f"namespace {ns}\n{{\n" + "\n".join(bodies) + "\n}\n"
        safe = ns.replace(".", "_")
        write(OUT / f"PageModels.{safe}.generated.cs", content)


if __name__ == "__main__":
    if OUT.exists():
        for file in OUT.glob("*.generated.cs"):
            file.unlink()
    gen_entities()
    gen_grid_types()
    gen_form_properties()
    gen_page_models()
    print("Generated mock C# files under Mock/Generated/")
