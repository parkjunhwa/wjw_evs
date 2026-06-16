#!/usr/bin/env python3
"""Rebuild mock metadata with per-view model property mapping."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
views = ROOT / "Views"

model_types = set()
for_props = set()
nested_for_props: dict[str, set[str]] = {}
model_props_by_type: dict[str, set[str]] = {}
grid_types: set[str] = set()
list_props_by_type: dict[str, list[tuple[str, str]]] = {}
single_object_props_by_type: dict[str, set[str]] = {}
bool_model_props: set[str] = set()
type_aliases: dict[str, str] = {
    "WJW_SYSCOM_FIELD_H": "WJW_EVS_SYSCOM_FIELD_H",
    "WJW_SYSCOM_FIELD_L": "WJW_EVS_SYSCOM_FIELD_L",
}

SKIP_MEMBERS = {"HasValue", "Value", "Count", "Length", "ToString"}


def is_entity_like(name: str) -> bool:
    return name.startswith(("WJS_", "WJW_", "EVS_"))


for cshtml in views.rglob("*.cshtml"):
    text = cshtml.read_text(encoding="utf-8", errors="ignore")
    m = re.search(r"@model\s+([\w\.]+)", text)
    if not m:
        continue
    model_type = m.group(1).split(".")[-1]
    model_types.add(model_type)

    for prop in re.findall(r"For\(m => m\.([A-Za-z0-9_]+)", text):
        for_props.add(prop)
        if "." in prop:
            root = prop.split(".", 1)[0]
            nested_for_props.setdefault(root, set()).update([prop])

    for path in re.findall(r"For\(m => m\.([A-Za-z0-9_.]+)", text):
        if "." in path:
            root = path.split(".", 1)[0]
            if is_entity_like(root):
                single_object_props_by_type.setdefault(model_type, set()).add(root)

    props = set(re.findall(r"Model\.([A-Za-z0-9_]+)", text))
    model_props_by_type.setdefault(model_type, set()).update(props)

    for root, member in re.findall(r"Model\.([A-Za-z0-9_]+)\.([A-Za-z0-9_]+)", text):
        if member in SKIP_MEMBERS or root.endswith("_LIST"):
            continue
        if is_entity_like(root):
            single_object_props_by_type.setdefault(model_type, set()).add(root)

    for prop, _type_name in re.findall(r"Model\.([A-Za-z0-9_]+)\s*=\s*new\s+([A-Za-z0-9_]+)", text):
        if is_entity_like(prop):
            single_object_props_by_type.setdefault(model_type, set()).add(prop)

    for gt in re.findall(r"DataGrid<([A-Za-z0-9_]+)>", text):
        grid_types.add(gt)

    for item_type, prop in re.findall(
        r"List<([A-Za-z0-9_]+)>\s+\w+\s*=\s*Model\.([A-Za-z0-9_]+)", text
    ):
        list_props_by_type.setdefault(model_type, []).append((prop, item_type))
        grid_types.add(item_type)

    for prop in re.findall(r"Model\.([A-Za-z0-9_]+)\.HasValue", text):
        bool_model_props.add(prop)

for mt, props in model_props_by_type.items():
    lists = list(list_props_by_type.get(mt, []))
    seen = {p for p, _ in lists}
    singles = single_object_props_by_type.get(mt, set())
    list_prop_names = {p for p, _ in lists}
    singles -= list_prop_names

    for p in sorted(props):
        if p in seen or p in singles or p == "AUTH":
            continue
        if p.endswith("_LIST"):
            lists.append((p, "SelectListItem"))
            seen.add(p)
        elif (
            p in grid_types
            or p.startswith("WJS_")
            or p.startswith("WJW_")
            or "GRID" in p
            or p.startswith("DASHBOARD_")
            or "_grd" in p.lower()
        ):
            lists.append((p, p))
            grid_types.add(p)
            seen.add(p)

    if lists:
        list_props_by_type[mt] = lists
    if singles:
        single_object_props_by_type[mt] = singles

for singles in single_object_props_by_type.values():
    singles.discard("AUTH")
    singles.discard("HEADER")
    singles.discard("EVS_Common_Column")

Path(ROOT / "tools").mkdir(exist_ok=True)
json.dump(
    {
        "model_types": sorted(model_types),
        "for_props": sorted(for_props),
        "all_model_props": sorted({p for props in model_props_by_type.values() for p in props}),
        "grid_types": sorted(grid_types),
        "list_props_by_type": {k: v for k, v in list_props_by_type.items()},
        "single_object_props_by_type": {
            k: sorted(v) for k, v in single_object_props_by_type.items()
        },
        "bool_model_props": sorted(bool_model_props),
        "type_aliases": type_aliases,
    },
    open(ROOT / "tools/mock-metadata.json", "w"),
    indent=2,
)
print("metadata rebuilt")
