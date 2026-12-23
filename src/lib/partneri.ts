import { url } from './wp';

export interface Partner { nazov: string; odkaz: string; farba: string; text: string; logo: string; recenzia: string; stranky: string[]; free_spiny: string; reg: { vstupny: string; spiny: string }; popis: string; reg_veta?: string; akcie?: string[][] }

/** Our partners. `odkaz` = affiliate redirect (src/data/affiliate.json), `stranky` = page slugs that show the partner's live offers. */
export const partneri: Record<string, Partner> = {
        "tipsport": {
            "nazov": "Tipsport", "odkaz": "/tipsport", "farba": "#0296f6", "text": "#ffffff",
            "logo": "logo-tipsport.webp", "recenzia": "/casino/tipsport/",
            "stranky": ["tipsport-free-spiny", "tipsport-promo-kod", "tipsport-prihlasenie"],
            "free_spiny": "/tipsport-free-spiny/",
            "reg": {"vstupny": "7 777 €", "spiny": "500 free spinov"},
            "popis": "Najväčšia slovenská značka s dennou Freespinmániou.",
        },
        "eurogold": {
            "nazov": "EuroGold", "odkaz": "/eurogold", "farba": "#441616", "text": "#f3c766",
            "logo": "logo-eurogold.webp", "recenzia": "/casino/eurogold/",
            "stranky": ["eurogold-free-spiny", "eurogold-promo-kod", "eurogold-prihlasenie", "eurogold-pobocky"],
            "free_spiny": "/eurogold-free-spiny/",
            "reg": {"vstupny": "15 000 €", "spiny": "30 free spinov"},
            "popis": "Spiny bez vkladu hneď po registrácii a overení účtu.",
        },
        "go4games": {
            "nazov": "Go4Games", "odkaz": "/g4g", "farba": "#00a4d8", "text": "#ffffff",
            "logo": "logo-go4games.webp", "recenzia": "/casino/go4games/",
            "stranky": ["go4games-promo-kod", "go4games-prihlasenie", "go4games-free-spiny"],
            "free_spiny": "/go4games-free-spiny/",
            "reg": {"vstupny": "4 000 €", "spiny": "44 free spinov"},
            "popis": "Každý deň v týždni iná akcia, cez víkend turnaje.",
        },
        "gameworldbet": {
            "nazov": "GameWorld", "odkaz": "/gameworldbet", "farba": "#22120a", "text": "#f0c36a",
            "logo": "logo-gameworldbet.webp", "recenzia": "/casino/gameworldbet/",
            "stranky": ["gameworldbet-promo-kod", "gameworldbet-prihlasenie", "gameworldbet-free-spiny"],
            "free_spiny": "/gameworldbet-free-spiny/",
            "reg": {"vstupny": "", "spiny": "20 free spinov"},
            "reg_veta": "<b>20 free spinov</b> za overenie účtu bez vkladu<span>v balíku až 150 FS a poistka prvých 50 €</span>",
            "popis": "Denný bonus a agentské spiny za vklad.",
        },
        "rebuy-stars": {
            "nazov": "Rebuy Stars", "odkaz": "/crs", "farba": "#7a1f4e", "text": "#ffd23f",
            "logo": "logo-rebuy-stars.webp", "recenzia": "/casino/rebuy-stars/",
            "stranky": ["rebuy-stars-promo-kod", "rebuy-stars-prihlasenie", "rebuy-stars-free-spiny"],
            "free_spiny": "/rebuy-stars-free-spiny/",
            "reg": {"vstupny": "200 € bez rizika", "spiny": "denné spiny"},
            "popis": "Denné spiny za pretočenie na eGaming hrách.",
        },
        "kajot-intacto": {
            "nazov": "Kajot Intacto", "odkaz": "/kajot", "farba": "#c8102e", "text": "#ffffff",
            "logo": "logo-kajot-intacto.webp", "recenzia": "/casino/kajot-intacto/",
            "stranky": ["kajot-casino", "kajotwin-casino", "kajot-intacto-free-spiny", "kajot-intacto-promo-kod", "kajot-intacto-prihlasenie", "automaty-zdarma-kajot"],
            "free_spiny": "/kajot-intacto-free-spiny/",
            "reg": {"vstupny": "7 000 €", "spiny": "200 free spinov"},
            "reg_veta": "<b>200 free spinov</b> za dokončenie registrácie<span>uvítací balík až 7 000 € + 500 FS</span>",
            "popis": "Uvítací balík: free spiny od registrácie a vkladové bonusy v 6 misiách.",
        },
        "allwyn": {
            "nazov": "Allwyn", "odkaz": "/allwyn", "farba": "#2b1a7a", "text": "#ffffff",
            "logo": "logo-allwyn.webp", "recenzia": "/casino/allwyn/",
            "stranky": ["sazka-hry", "allwyn-free-spiny", "allwyn-promo-kod", "allwyn-prihlasenie"],
            "free_spiny": "/allwyn-free-spiny/",
            "reg": {"vstupny": "10 000 €", "spiny": "500 spinov bez rizika"},
            "reg_veta": "<b>500 spinov bez rizika</b> pre nového hráča<span>VIP bonus 100 % až 10 000 € od vkladu 500 €</span>",
            "popis": "Prvých 500 spinov po 0,50 €: prehru z nich ti vrátia.",
            "akcie": [
                ["Prvých 500 spinov bez rizika", "/allwyn-vstupny-bonus"],
                ["VIP vstupný bonus", "/allwyn-vip"],
            ],
        },
    };

export const partnerOfPage = (slug: string) => Object.keys(partneri).find((k) => partneri[k].stranky.includes(slug)) ?? null;
export const odkaz = (slug: string) => url(partneri[slug]?.odkaz ?? '/');
