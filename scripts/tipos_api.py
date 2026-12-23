"""Oficiálne JSON endpointy webu tipos.sk (tie, ktoré používa dátumový výber „Výsledky žrebovania“ na stránke hry).

  POST /Millennium.CiselneLoterie/<Hra>/GetZrebovania   Rok, Mesiac            → zoznam dátumov žrebovaní v mesiaci
  POST /Millennium.CiselneLoterie/<Hra>/GetForDate      datumZrebovania=Y-m-d  → čísla, jackpot, tabuľka výhier

Odpoveď je JSON zabalený do reťazca (dvojité kódovanie). Žrebovania sú verejné údaje; ťaháme ich pomaly (pauza medzi volaniami).
`preved()` vracia žrebovanie v tvare, ktorý berie plugin spiny-core (POST spiny/v1/loterie) + rozšírenie jackpot/top/tab.
"""
import json
import time
import urllib.parse
import urllib.request

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128 Safari/537.36"
# náš kľúč → (názov triedy v API, slug stránky na tipos.sk)
HRY = {
    "loto": ("Loto", "loto"), "loto-5-z-35": ("Loto5z35", "loto-5-z-35"), "eurojackpot": ("Eurojackpot", "eurojackpot"),
    "euromiliony": ("Euromiliony", "euromiliony"), "keno-10": ("Keno10", "keno-10"), "extra-vyplata": ("ExtraVyplata", "extra-vyplata"),
    "vsetko-alebo-nic": ("VsetkoAleboNic", "vsetko-alebo-nic"),
}
STLPCE = {   # stĺpce tabuľky výhier, ktoré ukladáme (poradie dáva hlavičku na webe)
    "loto": ["Poradie", "PocetUhadnutych", "VyskaVyhryTah1", "PocetVyhierTah1", "VyskaVyhryTah2", "PocetVyhierTah2"],
    "keno-10": ["Poradie", "PocetVkladov", "VyskaVyhry", "PocetVyhier"],
}
STLPCE_STD = ["Poradie", "PocetUhadnutych", "VyskaVyhry", "PocetVyhier"]


def _post(hra, endpoint, data, pokusy=3):
    trieda, slug = HRY[hra]
    req = urllib.request.Request(
        f"https://www.tipos.sk/Millennium.CiselneLoterie/{trieda}/{endpoint}", data=urllib.parse.urlencode(data).encode(),
        headers={"User-Agent": UA, "X-Requested-With": "XMLHttpRequest", "Referer": f"https://www.tipos.sk/loterie/{slug}"})
    for i in range(pokusy):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                t = json.loads(r.read().decode("utf-8"))
            return json.loads(t) if isinstance(t, str) else t
        except Exception:
            if i == pokusy - 1:
                raise
            time.sleep(2 * (i + 1))


def datumy(hra, rok, mesiac):
    return [d[:10] for d in (_post(hra, "GetZrebovania", {"Rok": rok, "Mesiac": mesiac}) or [])]


def zrebovanie(hra, datum):
    return _post(hra, "GetForDate", {"datumZrebovania": datum})


def _i(v):
    return [int(x) for x in v]


def preved(hra, datum, raw):
    """API odpoveď → žrebovanie pre plugin. None, keď to nie sú použiteľné údaje."""
    if not raw:
        return None
    tahy, extra = [], {}
    if hra == "loto":
        tahy = [{"nazov": "1. ťah", "cisla": _i(raw["ZrebovanieTah1"]), "doplnkove": _i([raw["ZrebovanieTah1Add"]]) if raw.get("ZrebovanieTah1Add") else []},
                {"nazov": "2. ťah", "cisla": _i(raw["ZrebovanieTah2"]), "doplnkove": _i([raw["ZrebovanieTah2Add"]]) if raw.get("ZrebovanieTah2Add") else []}]
    else:
        add = raw.get("ZrebovanieAdd")
        dop = _i(add) if isinstance(add, list) else (_i([add]) if add not in (None, "") else [])
        if hra == "keno-10":
            dop = []
            if add not in (None, ""):
                extra["Keno Plus číslo"] = str(add)
        tahy = [{"nazov": "Žrebovanie", "cisla": _i(raw["Zrebovanie"]), "doplnkove": dop}]
    if not tahy[0]["cisla"]:
        return None
    stl = STLPCE.get(hra, STLPCE_STD)
    tab = []
    for r in ((raw.get("TabulkaVyhier") or {}).get("Loteria") or []):
        tab.append([str(r.get(k, "")) for k in stl])
    jackpot = raw.get("Jackpot") or raw.get("JackpotGarant") or ""
    return {"datum": datum, "tahy": tahy, "joker": "".join(str(x) for x in (raw.get("ZrebovanieJoker") or [])), "extra": extra,
            "jackpot": jackpot, "top": raw.get("TopWin") or "", "tab": tab}
