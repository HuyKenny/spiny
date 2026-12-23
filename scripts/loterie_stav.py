"""data/loterie.json: archive of the last 120 draws of every lottery (port of sp_loterie_uloz from the WordPress plugin)."""
import json
import re
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
HRY = ("loto", "loto-5-z-35", "eurojackpot", "euromiliony", "keno-10", "extra-vyplata", "vsetko-alebo-nic")
txt = lambda s: re.sub(r"\s+", " ", re.sub(r"<[^>]*>", "", str(s))).strip()


def cisty(z):
    if not re.fullmatch(r"\d{4}-\d\d-\d\d", z.get("datum") or "") or not z.get("tahy"):
        return None
    o = {"datum": z["datum"], "tahy": [{"nazov": txt(t.get("nazov", "")), "cisla": [int(c) for c in t.get("cisla", [])],
         "doplnkove": [int(c) for c in t.get("doplnkove", [])]} for t in z["tahy"]],
         "joker": re.sub(r"\D", "", str(z.get("joker") or "")), "extra": {txt(k): txt(v) for k, v in (z.get("extra") or {}).items()}}
    for k in ("jackpot", "top"):
        if z.get(k):
            o[k] = txt(z[k])
    if z.get("tab"):
        o["tab"] = [[txt(c) for c in r[:8]] for r in z["tab"][:20]]
    return o


def uloz(hry, data=DATA):
    """hry = {hra: draw | [draws]}. Returns games whose stored data changed."""
    f = Path(data) / "loterie.json"
    vsetko, zmenene = json.loads(f.read_text()), []
    for hra, z in hry.items():
        if hra not in HRY:
            continue
        stare = vsetko.get(hra, {"archiv": []})["archiv"]
        d = {x["datum"]: x for x in stare}
        d.update({c["datum"]: c for c in map(cisty, [z] if isinstance(z, dict) else z) if c})
        nove = [d[k] for k in sorted(d, reverse=True)[:120]]
        if nove and nove != stare:
            vsetko[hra] = {"archiv": nove}
            zmenene.append(hra)
    if zmenene:
        f.write_text("{\n" + ",\n".join(json.dumps(k) + ': {"archiv": [\n' + ",\n".join(json.dumps(z, ensure_ascii=False) for z in v["archiv"]) + "\n]}"
                                       for k, v in vsetko.items()) + "\n}\n")
    return zmenene
