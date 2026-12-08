# AGENTS.md

Pravidlá pre AI agenta (Codex) v tomto repozitári. Zadanie projektu je v `HANDOVER.md`. Pri rozpore platí tento súbor pre spôsob práce a `HANDOVER.md` pre funkčnosť.

## Projekt v skratke
Lokálna desktopová aplikácia (Tauri 2 + React + TypeScript) pre laikov na prípravu žiadostí podľa GDPR, ich odovzdanie do poštového klienta a archiváciu odpovedí. Používatelia sú laici, dáta sú vysoko citlivé (bankové, telekomunikačné, zdravotné).

## Štruktúra repozitára
```
src/domain/      čisté TS funkcie: lehoty, stavy, šablóny, mapovanie cieľov (bez Tauri, bez React)
src/storage/     práca s archívom cez Tauri príkazy, validácia schém, index v pamäti
src/ui/          React komponenty a obrazovky
src/i18n/sk.json všetky texty UI
src-tauri/       Rust: príkazy pre súbory, hash, sieť, podpisy, systémové volania
schemas/         JSON Schema 2020-12 (zdroj pravdy pre dáta)
templates/       manifest a textové bloky šablón
data/            sviatky, testovacie vektory, zabudovaný katalóg
```

## Príkazy
- Inštalácia: `npm ci`
- Vývoj: `npm run tauri dev`
- Testy TS: `npm test`
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Rust: `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` (v `src-tauri/`)
- Pred každým odovzdaním zmeny musia prejsť všetky vyššie uvedené.

Ak skript ešte neexistuje, vytvor ho v `package.json` ako súčasť prvej úlohy.

## Pravidlá práce
1. Rob malé, ucelené zmeny k jednej úlohe. Na konci zhrň: čo si zmenil, prečo, ako si to otestoval, čo zostáva otvorené.
2. Doménovú logiku píš najprv ako testy, potom implementáciu (lehoty, stavový automat, renderovanie šablón, validácia).
3. Neimplementuj predpoklady označené v `HANDOVER.md` ako **⚠ OVERIŤ** ako definitívne. Urob ich konfigurovateľné a uveď ich v zhrnutí.
4. Ak je zadanie nejasné alebo v rozpore, zastav sa a pomenuj otázku. Nevymýšľaj právne pravidlá.
5. Nemeň texty šablón v `templates/` (právny obsah). Ak nájdeš chybu, nahlás ju; zmeny šablón robí vlastník projektu.
6. Nemeň schémy v `schemas/` bez zvýšenia `schemaVersion` a pridania migrácie s testom.

## Závislosti
- Žiadna nová závislosť (npm ani crate) bez zdôvodnenia v zhrnutí: prečo je potrebná, prečo to nejde rozumne bez nej, kto ju udržiava.
- Uprednostni štandardnú knižnicu a oficiálne Tauri pluginy.
- Zakázané: Tauri `shell` plugin, knižnice na šablóny s logikou (Handlebars, EJS, Nunjucks…), analytika, crash reporting, akékoľvek SDK tretích strán so sieťovou komunikáciou.
- Lockfiles (`package-lock.json`, `Cargo.lock`) sú v gite.

## Bezpečnosť (nevyjednávateľné)
- **Sieť:** len z Rust vrstvy a len na URL zo zoznamu v `src-tauri/src/net/allowlist.rs`. Frontend nemá prístup na internet. CSP: `default-src 'self'`, bez `unsafe-eval`, bez externých skriptov, fontov a obrázkov.
- **Žiadna telemetria** ani iný odchádzajúci prenos dát.
- **Súborový systém:** zápis len do priečinka archívu a do Application Support aplikácie. Všetky cesty normalizuj a odmietni `..`, absolútne cesty z importov a symlinky mimo archívu.
- **Atomický zápis** JSON (temp súbor v tom istom priečinku + rename).
- **Originály importov** nikdy neprepisuj ani nemaž bez výslovného potvrdenia používateľa.
- **Nedôveryhodný obsah** (prijaté e-maily, PDF, HTML): nikdy nevykresľuj HTML so skriptmi ani s externými zdrojmi; nikdy nevkladaj cez `dangerouslySetInnerHTML` bez sanitizácie; súbory otváraj v systémových aplikáciách.
- **Šablóny:** jediná syntax je `{{premenna}}` s jednoduchým nahradením textu. Žiadne `eval`, `new Function`, dynamické importy z dát.
- **Katalóg:** prijmi len s platným Ed25519 podpisom a s `catalogVersion` vyššou ako nainštalovaná.
- **Tajomstvá** (certifikáty, kľúče updatera) nikdy v repozitári ani v logoch.
- **Logy** neobsahujú osobné údaje (mená, e-maily, čísla, obsah žiadostí). Lokálne logy len na diagnostiku, bez odosielania.

## Kódovanie
- TypeScript `strict: true`, žiadne `any` bez komentára s dôvodom.
- Dátumy lehôt ako kalendárne dátumy `YYYY-MM-DD` cez vlastné funkcie v `src/domain/calendar.ts`; nepoužívaj JS `Date` na aritmetiku dátumov.
- Sviatky nikdy nehardkóduj; čítaj ich z `data/holidays-sk.json`.
- Identifikátory: ULID.
- Všetky texty UI v `src/i18n/sk.json`. Jazyk UI: zrozumiteľná slovenčina pre laika, vykanie, bez právnického žargónu (právne pojmy len s vysvetlením).
- Prístupnosť: všetky ovládacie prvky dostupné klávesnicou, popisky pre čítačky obrazovky, svetlý aj tmavý režim.

## Testy
- Každá funkcia v `src/domain/` má jednotkové testy vrátane hraničných prípadov.
- `data/deadline-test-vectors.json` je povinný test.
- Test manifestu šablón: každý blok existuje, každá premenná použitá v blokoch je definovaná v `variables`, každý cieľ odkazuje na existujúcu šablónu, skupiny majú platné `minSelect`/`maxSelect`.
- Validačné testy schém: aspoň jeden platný a jeden neplatný príklad pre každú schému.
- Testy nesmú používať skutočné osobné údaje.

## Čo nerobiť
- Neodosielaj e-maily (žiadne SMTP).
- Nepridávaj prihlasovanie, cloud, synchronizáciu.
- Nemeň bezpečnostné nastavenia (CSP, capabilities, allowlist) bez výslovnej požiadavky a záznamu v `SECURITY.md`.
- Netvrď v UI, že aplikácia poskytuje právne poradenstvo alebo zaručuje výsledok.
