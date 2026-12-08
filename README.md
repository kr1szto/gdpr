# GDPR Tool

Slovenský webový asistent na prípravu žiadostí podľa GDPR, výber prevádzkovateľov a evidenciu podaní.

## Začíname v Codexe

Otvorte koreň repozitára v Codexe. Pravidlá práce sú v [AGENTS.md](AGENTS.md). Pred zmenou si prečítajte [produktovú dokumentáciu](PRODUCT.md), [roadmapu](ROADMAP.md) a relevantnú časť [špecifikácie](SPEC.md). Stav importu, overenie a otvorené body sú v [HANDOFF.md](HANDOFF.md).

Vyžaduje sa Node.js 22 alebo novší.

```sh
cd app
npm test
npm run dev
```

Podrobnosti o zostavení a hostingu sú v [dokumentácii aplikácie](app/README.md).

| Umiestnenie | Obsah |
|---|---|
| `app/` | Zdrojový kód verzie 5 zo Sites, testy, zostavenie a konfiguračné vzory |
| `data/source/` | Vstupný katalóg kontaktov XLSX a slovenské vzory žiadostí |
| `archive/codex-design/` | Starší návrh lokálnej aplikácie pre macOS, doménové schémy, šablóny a syntetické príklady |
| `archive/exports/` | Pôvodný dokumentačný archív a dva skoršie exporty |
| `archive/` | Pôvodný backlog a používateľská dokumentácia |

[Verejná publikácia GDPR asistenta](https://gdpr-asistent-sk.pmsg-9964.chatgpt.site/)
