#!/usr/bin/env python3
"""Weekly (Monday, GitHub Actions): draws missing in data/historia, long-term number statistics (data/loterie-stat.json) and the 120-draw archive.
Source: public JSON endpoints of tipos.sk, one request at a time with a pause. The CSV files are written by build-static.mjs."""
import datetime
import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import loterie_stav as S
import tipos_api as T

H = S.DATA / "historia"
ROZSAH = {"loto": 49, "loto-5-z-35": 35, "eurojackpot": 50, "euromiliony": 33, "keno-10": 80, "extra-vyplata": 27, "vsetko-alebo-nic": 22}


def nacitaj(hra):
    return {k: v for f in sorted(H.glob(f"{hra}-20??.json")) for k, v in json.loads(f.read_text()).items()}


def zapis(hra, data):
    H.mkdir(parents=True, exist_ok=True)
    for rok in {d[:4] for d in data}:
        s = "{\n" + ",\n".join(f'"{d}": ' + json.dumps(data[d], ensure_ascii=False, separators=(",", ":")) for d in sorted(data) if d[:4] == rok) + "\n}\n"
        f = H / f"{hra}-{rok}.json"
        if not f.exists() or f.read_text() != s:
            f.write_text(s)


def stiahni(hra):
    data, dnes = nacitaj(hra), datetime.date.today()
    prvy = datetime.date.fromisoformat(max(data)).replace(day=1) if data else datetime.date(2022, 1, 1)
    y, m, nove = prvy.year, prvy.month, 0
    while (y, m) <= (dnes.year, dnes.month):
        for d in T.datumy(hra, y, m):
            if d in data and (dnes - datetime.date.fromisoformat(d)).days > 3:
                continue
            z = T.preved(hra, d, T.zrebovanie(hra, d))
            time.sleep(0.25)
            if z:
                data[d] = z
                nove += 1
        y, m = (y, m + 1) if m < 12 else (y + 1, 1)
    print(hra, "stiahnuté", nove, "spolu", len(data), max(data), flush=True)
    zapis(hra, data)
    return data


def statistika(hra, data):
    dni, frekv, dlzka = sorted(data), {}, {}
    for i, d in enumerate(reversed(dni)):
        for t in data[d]["tahy"]:
            for c in t["cisla"]:
                frekv[c] = frekv.get(c, 0) + 1
                dlzka.setdefault(c, i)
    for c in range(1, ROZSAH[hra] + 1):
        frekv.setdefault(c, 0)
        dlzka.setdefault(c, len(dni))
    return {"pocet": len(dni), "od": dni[0], "do": dni[-1], "frekv": list(frekv.items()), "dlzka": list(dlzka.items())}


if __name__ == "__main__":
    chyby = []

    def beh(hra):
        try:
            return hra, stiahni(hra)
        except Exception as e:  # keep the last known state of this game
            chyby.append(f"{hra}: {type(e).__name__} {e}")
            return hra, nacitaj(hra)

    with ThreadPoolExecutor(2) as ex:
        vsetko = dict(ex.map(beh, S.HRY))
    (S.DATA / "loterie-stat.json").write_text(json.dumps({h: statistika(h, d) for h, d in vsetko.items() if d}, ensure_ascii=False) + "\n")
    print("zmenené archívy:", S.uloz({h: [d[k] for k in sorted(d, reverse=True)[:120]] for h, d in vsetko.items() if d}))
    if chyby:
        print("CHYBY:", "; ".join(chyby), file=sys.stderr)
        sys.exit(1 if len(chyby) == len(S.HRY) else 0)
