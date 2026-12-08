# Odovzdanie do Codexu

8. decembra 2026

## Východisko

- Pracovným repozitárom je [kr1szto/gdpr](https://github.com/kr1szto/gdpr). Zmeny kódu a dotknutej dokumentácie patria do spoločnej revízie.
- Obsah `app/` pochádza zo zdrojovej revízie Sites `adcbe16a80e698e9e6156bb1e82ac1120ecc3b47`. Sites eviduje túto revíziu pri uloženej verzii 5. Snímka obsahuje zdrojové súbory vrátane deklarácie hostingu a migrácie D1.
- Zachovaný je celý dostupný obsah priečinka `GDPR Tool`, vrátane pôvodného dokumentačného archívu v `archive/exports/`. Pracovné kópie dokumentov sú v koreni. Priložené sú aj dohľadané projektové podklady uložené mimo priečinka.
- Lokálny priečinok `/Users/kristianslovak/Documents/GDPR Tool` bol 8. decembra 2026 skontrolovaný a inicializovaný ako Git repozitár s remote `origin` smerujúcim na `https://github.com/kr1szto/gdpr.git`. Vzdialený repozitár pred prvým pushom neobsahoval žiadne referencie.
- Samostatný HTML súbor v staršom exporte `GDPR_Asistent_Web.zip` patrí k skoršej zostave. README importovanej aplikácie naň odkazuje, no zdrojová revízia Sites ho medzi sledovanými súbormi neobsahuje.

## Overenie a otvorené body

- Na Node.js 24.22.3 prešlo zostavenie a všetkých 11 existujúcich testov. Testy pokrývajú šablóny, výber BCC, lokálnu históriu a simulované odosielanie.
- Manuálne overenie v produkčnom prehliadači a skutočné odoslanie ostávajú otvorené. Import neobsahuje hodnoty tajomstiev hostingu ani prevádzkové dáta.
- Najbližší krok podľa [roadmapy](ROADMAP.md) je manuálne overenie R0 proti publikácii. GDPR-04 nadväzuje na aktuálnu schému histórie. Pri návrhu GDPR-01 koordinujte identifikátory katalógu a histórie.

## Záznam zmien

- 8. decembra 2026 · Príprava lokálneho vývojového repozitára. Na Node.js 24.9.0 prešiel `npm test` v `app/` vrátane buildu a všetkých 11 testov. Generované súbory `app/dist/` a systémové `.DS_Store` sú vylúčené z Gitu. Produkcia nebola týmto overením testovaná ani nasadená.
