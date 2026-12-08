# HANDOVER — GDPR Asistent (pracovný názov)

Tento dokument je zadanie pre implementáciu. Záväzné pravidlá práce sú v `AGENTS.md`.
Dátové štruktúry sú v `schemas/`, šablóny v `templates/`, referenčné dáta a testovacie vektory v `data/` (`holidays-sk.json`, `authority-sk.json`, `deadline-test-vectors.json`), vzorové výstupy v `examples/`.

Body označené **⚠ OVERIŤ** sú nepotvrdené predpoklady. Neimplementuj ich ako hotovú pravdu; implementuj ich tak, aby sa dali ľahko zmeniť, a nahlás výsledok overenia.

---

## 1. Účel

Lokálna desktopová aplikácia pre laika (dotknutú osobu podľa GDPR), ktorá:

1. pomôže vybrať, čo chce človek dosiahnuť (v bežnom jazyku, nie podľa článkov GDPR),
2. pomôže vybrať firmy (prevádzkovateľov), s ktorými má vzťah,
3. vygeneruje žiadosť zo schválených šablón a pripraví e-mail na odoslanie v používateľovom poštovom klientovi,
4. vedie archív žiadostí, korešpondencie a prijatých údajov a stráži zákonné lehoty,
5. pripraví archív tak, aby nad ním v budúcnosti mohla pracovať AI (čitateľné súbory, extrahovaný text, pevná schéma).

Aplikácia **neposkytuje právne poradenstvo**. Toto musí byť jasne uvedené v onboardingu aj v pätičke sprievodcu.

## 2. Cieľový používateľ

- Laik bez znalosti GDPR a bez technických znalostí.
- macOS (verzia 1). Neskôr Windows a Linux.
- Slovenčina ako jediný jazyk UI vo verzii 1. Texty pripravené na lokalizáciu (žiadne natvrdo zapísané reťazce v komponentoch).

UX princípy:
- Jeden krok = jedna otázka. Žiadne právne pojmy bez vysvetlenia.
- Pri každom rozhodnutí, ktoré má dôsledky (výmaz, odvolanie všetkých súhlasov), zobraz zrozumiteľné upozornenie (`userWarnings` v manifeste šablón).
- Používateľ vždy vidí celý text žiadosti pred odoslaním a môže ho upraviť.
- Prístupnosť: ovládanie klávesnicou, dostatočný kontrast, svetlý aj tmavý režim.

## 3. Rozsah

### MVP (verzia 1.0)
- Onboarding: výber umiestnenia archívu, upozornenie na iCloud, kontrola FileVault, vyhlásenie „nie je právne poradenstvo“.
- Profil používateľa (meno, e-maily, telefón, adresy) uložený lokálne.
- Katalóg prevádzkovateľov (zabudovaný + podpísané aktualizácie) a vlastní prevádzkovatelia.
- Vzťahy (ja ↔ firma) so zákazníckymi číslami.
- Sprievodca podľa cieľov → výber šablóny → výber blokov → náhľad → úprava → odovzdanie do pošty.
- Všetky šablóny z `templates/manifest.json`.
- Archív v priečinkoch podľa sekcie 5.
- Stavový automat žiadosti (sekcia 6.3) a výpočet lehôt (sekcia 6.2).
- Prehľad „čo čaká“: žiadosti pred lehotou, po lehote, s ponukou urgencie.
- Manuálny import odpovedí (pretiahnutie `.eml`, PDF, ZIP, CSV, JSON, obrázkov) s výpočtom SHA-256.
- Extrakcia textu z `.eml` a textových PDF.
- Podpísaný a notarizovaný `.dmg`, automatické aktualizácie.

### Neskôr (nie v MVP)
- OCR naskenovaných PDF a obrázkov (kandidát: macOS Vision framework cez Swift bridge — ⚠ OVERIŤ realizovateľnosť v Tauri).
- IMAP import odpovedí (len na čítanie).
- AI vrstva (lokálny model; cloud len s výslovným súhlasom používateľa pri každom použití).
- Windows/Linux build.
- Rozbalenie a indexovanie ZIP exportov.

### Mimo rozsahu
- Odosielanie e-mailov priamo z aplikácie (SMTP). Aplikácia nikdy nepozná heslo k pošte.
- Akákoľvek telemetria, analytika, crash reporting na vzdialený server.
- Účty, prihlasovanie, cloudová synchronizácia.

## 4. Architektúra

### 4.1 Stack
- **Tauri 2** (Rust) — okno, prístup k súborovému systému, sieť, otváranie URL/súborov, updater.
- **Frontend:** TypeScript (strict), React, Vite.
- **Testy:** Vitest (TS), `cargo test` (Rust).
- **Validácia JSON:** Ajv proti schémam v `schemas/` (JSON Schema 2020-12).
- **Dátumy:** vlastná malá knižnica na kalendárne dátumy `YYYY-MM-DD` (bez časových pásiem). Nepoužívaj JS `Date` na výpočty lehôt.

### 4.2 Rozdelenie zodpovedností
| Vrstva | Zodpovednosť |
|---|---|
| `src/domain/` (TS, čisté funkcie) | lehoty, stavový automat, renderovanie šablón, mapovanie cieľov na šablóny, validácia |
| `src/storage/` (TS) | čítanie/zápis archívu cez Tauri príkazy, validácia proti schémam, budovanie indexu v pamäti |
| `src/ui/` (React) | sprievodca, prehľady, detail žiadosti, nastavenia |
| `src-tauri/` (Rust) | príkazy: atomický zápis súboru, hash, kopírovanie importov, sieť so zoznamom povolených URL, overenie podpisu katalógu, `fdesetup status`, otvorenie `mailto:` |

Doménová logika nesmie závisieť od Tauri — musí byť testovateľná v čistom Node/Vitest.

### 4.3 Kde žijú dáta
- **Nastavenia aplikácie:** `~/Library/Application Support/<bundle-id>/settings.json` (schéma `settings.schema.json`).
- **Archív používateľa:** priečinok, ktorý si používateľ vyberie (predvolene návrh `~/Documents/GDPR-archiv`, ale s upozornením na iCloud).
- **Zabudovaný katalóg a šablóny:** v balíku aplikácie (read-only). Aktualizovaný katalóg: `~/Library/Application Support/<bundle-id>/catalog/`.

Zdroj pravdy sú súbory v archíve. Index sa buduje v pamäti pri štarte a po každej zmene. Žiadna databáza v MVP.

## 5. Archív — štruktúra

```
<archiv>/
  archiv.json                               # metadáta archívu (archive.schema.json)
  profil.json                               # profil používateľa (profile.schema.json)
  prevadzkovatelia-vlastni/
    <controller-slug>.json                  # controller.schema.json, origin = "user"
  vztahy/
    <controller-slug>_<relationshipId>/
      vztah.json                            # relationship.schema.json
      ziadosti/
        <YYYY-MM-DD>_<templateId>_<requestId>/
          ziadost.json                      # request.schema.json
          korespondencia/
            <correspondenceId>.json         # correspondence.schema.json
            <correspondenceId>.eml          # originál, ak existuje
          prilohy/
            <artifactId>__<bezpecny-nazov>  # originál, nikdy sa neprepisuje
            <artifactId>.json               # artifact.schema.json
          text/
            <artifactId>.txt                # extrahovaný text
```

Pravidlá:
- Identifikátory: ULID (zoraditeľné podľa času).
- Názvy priečinkov a súborov: len `[a-z0-9-_.]`, diakritika transliterovaná, max. 120 znakov.
- Každý zápis JSON je atomický (zápis do dočasného súboru v tom istom priečinku + `rename`).
- Originály importovaných súborov sa nikdy nemenia ani nemažú bez výslovného potvrdenia používateľa. SHA-256 sa počíta pri importe a ukladá do `artifact.json`.
- Pri štarte aplikácia validuje všetky JSON; nevalidné súbory zobrazí v sekcii „Problémy v archíve“, nemaže ich a neopravuje automaticky.
- `schemaVersion` v každom súbore. Migrácie verzií: samostatné, testované funkcie; pred migráciou záloha dotknutých súborov.

## 6. Doménové pravidlá

### 6.1 Ciele → šablóny
Mapovanie je v `templates/manifest.json` (`goals`). UI zobrazuje ciele, nie články. Šablóny typu `followup` a `complaint` sa ponúkajú len v kontexte existujúcej žiadosti (parentRequestId).

Predvolené odporúčanie pre nového používateľa: začať prístupom (čl. 15). Ak používateľ zvolí výmaz bez predchádzajúcej žiadosti o prístup u tej istej firmy, zobraz upozornenie z manifestu (možno ho ignorovať).

### 6.2 Lehoty
Právny základ: čl. 12 ods. 3 GDPR (1 mesiac od doručenia, predĺženie o ďalšie 2 mesiace); výpočet podľa nariadenia Rady (EHS, Euratom) č. 1182/71, čl. 3.

Algoritmus `computeDeadline(start: CalendarDate, months: number, holidays): CalendarDate`:
1. Deň udalosti sa nezapočítava; mesačná lehota končí v deň s rovnakým číslom v cieľovom mesiaci.
2. Ak taký deň v cieľovom mesiaci neexistuje, lehota končí posledným dňom mesiaca.
3. Ak koniec pripadne na sobotu, nedeľu alebo deň pracovného pokoja, posúva sa na najbližší nasledujúci pracovný deň.
4. Základná lehota: `months = 1`. Predĺžená: `months = 3` od toho istého začiatku (1 + 2).

Začiatok = dátum doručenia. Pri e-maile sa predpokladá deň odoslania (`receivedAtAssumed`). UI vždy uvádza, že ide o odhad.

Dni pracovného pokoja sú v `data/holidays-sk.json` po rokoch. Ak rok v dátach chýba, výpočet použije len víkendy. `isEstimate = true`, ak pri výpočte (vrátane posunu cez prelom roka) chýbajú údaje o roku alebo majú iný status ako `verified`. UI vtedy zobrazí upozornenie. Slovensko v rokoch 2025–2026 menilo, ktoré sviatky sú dňami pracovného pokoja — preto **nikdy nehardkóduj sviatky v kóde**.

Testovacie vektory: `data/deadline-test-vectors.json`. Implementácia musí prejsť všetkými.

### 6.3 Stavový automat žiadosti

Stavy: `draft`, `sent`, `acknowledged`, `identity_requested`, `extended`, `answered`, `incomplete`, `reminder_sent`, `complaint_filed`, `closed_satisfied`, `closed_unsatisfied`, `withdrawn`.

| Z | Do | Spúšťač |
|---|---|---|
| draft | sent | používateľ potvrdí odoslanie |
| draft | withdrawn | používateľ zahodí koncept |
| sent | acknowledged / identity_requested / extended / answered / incomplete | import korešpondencie a výber typu |
| sent | reminder_sent | odoslaná urgencia (podriadená žiadosť) |
| acknowledged | identity_requested / extended / answered / incomplete / reminder_sent | ako vyššie |
| identity_requested | sent | odoslaná odpoveď na overenie (lehota sa prepočíta od tohto dňa — ⚠ OVERIŤ výklad, viď sekcia 11) |
| extended | answered / incomplete / reminder_sent | |
| incomplete | reminder_sent / answered / complaint_filed / closed_unsatisfied | |
| reminder_sent | answered / incomplete / complaint_filed | |
| answered | closed_satisfied / incomplete / closed_unsatisfied | posúdenie používateľom |
| complaint_filed | closed_satisfied / closed_unsatisfied | |
| akýkoľvek okrem closed_* | withdrawn | používateľ |

Každá zmena sa zapisuje do `statusHistory` s časom a voliteľnou poznámkou. Nepovolený prechod = chyba v doméne (test).

Upozornenia v prehľade:
- 7 dní pred lehotou: „Lehota sa blíži“.
- Po lehote bez stavu `answered`/`extended`: „Lehota uplynula“ + tlačidlo „Pripraviť urgenciu“.
- Po predĺženej lehote: ponuka podnetu na ÚOOÚ.

### 6.4 Renderovanie šablón
- Šablóna = zoradený zoznam blokov (`parts`) z manifestu. Bloky sú textové súbory v `templates/sk/blocks/`.
- Premenné: `{{nazov_premennej}}`. Žiadna iná syntax, žiadna logika, žiadne vykonávanie kódu.
- Pravidlo vynechania riadku: ak riadok obsahuje aspoň jednu premennú a **všetky** premenné na riadku sú prázdne a voliteľné, celý riadok sa vynechá.
- Chýbajúca povinná premenná = renderovanie zlyhá s chybou, ktorá pomenuje premennú (UI ju nechá doplniť).
- Neznáma premenná v bloku = chyba pri teste manifestu (CI).
- Bloky s `group` sa vyberajú zaškrtávaním; dodrž `minSelect`/`maxSelect` skupiny.
- Bloky s `categories` sa ponúkajú len prevádzkovateľom danej kategórie.
- Spájanie: vybrané bloky sa spoja prázdnym riadkom; po sebe idúce bloky tej istej skupiny (`group`) sa spoja jedným koncom riadku (odrážky dôvodov tvoria jeden zoznam).
- Premenné sa nahrádzajú aj v `subject`.
- Pri neskontrolovanej šablóne (`legalReview.status = unreviewed`) sa do `request.json` uloží tento stav.
- Referenčná implementácia správania je zachytená vo vzorových výstupoch v `examples/` (vygenerované z manifestu; slúžia ako snapshot testy).
- Výstup: `subject` + `bodyText` (čistý text, LF). Ukladá sa do `request.json` spolu s `bodySha256` a zoznamom použitých blokov a verzií šablóny.

## 7. Odovzdanie e-mailu

Poradie možností v UI:
1. **Otvoriť v poštovej aplikácii** (`mailto:` s `to`, `subject`, `body`, `bcc` = e-mail používateľa). Kódovanie cez `encodeURIComponent`, konce riadkov `%0D%0A`.
2. **Kopírovať** — samostatné tlačidlá pre príjemcu, predmet a text (pre webmail).
3. **Uložiť ako .eml** — sekundárne.

Po odovzdaní sa aplikácia spýta „Odoslal(a) ste e-mail?“ → áno nastaví `sent` a `sentAt`. Odporuč používateľovi, aby kópiu z BCC pretiahol do aplikácie ako dôkaz.

⚠ OVERIŤ prototypom: maximálna spoľahlivá dĺžka `mailto:` v Apple Mail, Outlook pre Mac a pri Gmaile nastavenom ako handler v prehliadači; správanie `.eml` s hlavičkou `X-Unsent: 1` v Apple Mail (predpoklad: Apple Mail ju ignoruje a otvorí správu ako prijatú). Ak text presiahne bezpečnú dĺžku, UI automaticky ponúkne „Kopírovať“ namiesto `mailto:`.

Pred odovzdaním UI zobrazí doménu príjemcu. Ak sa doména e-mailu nezhoduje s doménou `website` prevádzkovateľa (alebo `allowedEmailDomains`), zobraz výrazné upozornenie.

## 8. Bezpečnosť

### 8.1 Model hrozieb (MVP)
| Hrozba | Opatrenie |
|---|---|
| Podvrhnutý katalóg presmeruje žiadosti útočníkovi | katalóg podpísaný Ed25519, verejný kľúč zabudovaný v aplikácii; ochrana proti vráteniu na staršiu verziu (`catalogVersion` musí rásť); kontrola domény príjemcu |
| Škodlivý obsah v importovaných e-mailoch/súboroch | nikdy nevykresľovať HTML so skriptmi; e-maily zobrazovať ako text alebo sanitizované HTML bez externých zdrojov; PDF a ostatné súbory otvárať v systémových aplikáciách |
| Webové UI zneužité na prístup k súborom/sieti | Tauri capabilities: len potrebné príkazy; fs prístup obmedzený na archív a Application Support; žiadny `shell` plugin; prísna CSP bez `unsafe-eval` |
| Únik dát cez sieť | sieť len v Rust vrstve, len na URL zo zoznamu v kóde; žiadna telemetria |
| Kompromitovaná závislosť | minimum závislostí, lockfiles, `npm audit`, `cargo audit`, Dependabot |
| Podvrhnutá aktualizácia | Tauri updater s vlastným podpisovým kľúčom; distribúcia cez HTTPS |
| Krádež zariadenia / súborov | kontrola a odporúčanie FileVault; upozornenie na iCloud; v MVP bez šifrovania v aplikácii |
| Path traversal pri importe | normalizácia ciest, zákaz `..`, zápis len do priečinkov archívu |

### 8.2 Povolené sieťové ciele (MVP)
- URL katalógu + `.sig` (konfigurácia v Rust, nie v UI).
- URL updatera.
Nič iné. Pridanie cieľa vyžaduje zmenu v kóde a záznam v `SECURITY.md`.

## 9. Distribúcia (macOS)
- Apple Developer Program, certifikát **Developer ID Application**.
- Build, podpis a notarizácia v GitHub Actions; certifikát, heslá a kľúč updatera v GitHub Secrets.
- Výstup: `.dmg` s univerzálnou binárkou (Apple Silicon + Intel) — ⚠ OVERIŤ, či je Intel podpora potrebná.
- Hardened runtime zapnutý.
- Aktualizácie: Tauri updater, manifest a artefakty na GitHub Releases.
- Bez podpísaného buildu sa verzia nepovažuje za vydanú.

## 10. Fázy a akceptačné kritériá

**F0 — Repozitár a CI**
- Tauri 2 + React + TS strict + Vitest + ESLint; Rust fmt/clippy.
- CI: lint, typecheck, testy na každý PR.
- Podpísaný a notarizovaný `.dmg` „Hello world“ z CI sa otvorí na čistom Macu bez varovania Gatekeepera.

**F1 — Dáta a archív**
- Schémy z `schemas/` zaradené do projektu, Ajv validácia, testy s platnými aj neplatnými príkladmi.
- Onboarding: výber priečinka, `archiv.json`, `profil.json`, upozornenie na iCloud (detekcia cesty pod `~/Library/Mobile Documents` alebo `~/Documents`/`~/Desktop` pri zapnutej synchronizácii — ⚠ OVERIŤ spoľahlivú detekciu; inak zobraz upozornenie vždy), výsledok `fdesetup status`.
- Atomický zápis, index v pamäti, sekcia „Problémy v archíve“.

**F2 — Lehoty a stavy**
- `computeDeadline` prechádza všetkými vektormi v `data/deadline-test-vectors.json`.
- Stavový automat s testami povolených aj zakázaných prechodov.

**F3 — Katalóg, vzťahy, sprievodca, šablóny**
- Zabudovaný katalóg (zatiaľ ukážkový, viď sekcia 11), vlastní prevádzkovatelia, vzťahy.
- Test manifestu: každá premenná v blokoch je definovaná, každý blok existuje, každý cieľ odkazuje na existujúcu šablónu.
- Renderovanie podľa 6.4 s testami pravidla vynechania riadku.
- Sprievodca: cieľ → firmy → identifikácia → bloky → náhľad/úprava.

**F4 — Odovzdanie a odoslanie**
- `mailto:`, kopírovanie, `.eml`; kontrola domény príjemcu; potvrdenie odoslania.

**F5 — Import a prehľady**
- Pretiahnutie súborov k žiadosti, SHA-256, `artifact.json`, extrakcia textu z `.eml` a textových PDF.
- Prehľad „čo čaká“ s upozorneniami z 6.3, ponuka urgencie/doplnenia/podnetu.

**F6 — Podpísané aktualizácie**
- Overenie podpisu katalógu, anti-rollback, updater aplikácie.

## 11. Otvorené body ⚠

1. **Katalóg prevádzkovateľov:** v repozitári nie je overený katalóg. Kontakty na DPO sa musia ručne overiť zo zásad ochrany súkromia každej firmy (`verification.sourceUrl`, `verifiedAt`). Kým nie sú overené, katalóg obsahuje len testovacie záznamy označené `"origin": "test"` a UI ich v produkčnom builde nezobrazí. Zvážiť prevzatie dát z datarequests.org (licencia CC0 — overiť aktuálny stav a pokrytie SK).
2. **Lehota po žiadosti o overenie totožnosti:** EDPB Guidelines 01/2022 uvádzajú, že ak prevádzkovateľ oprávnene žiada doplňujúce informácie na overenie, lehota môže začať plynúť až od ich prijatia. Implementuj prepočet lehoty od dátumu odpovede používateľa, ale s textom „odhad“.
3. **Podnet na ÚOOÚ:** šablóna `podnet_uoou` je pomôcka. Náležitosti návrhu na začatie konania (§ 100 zákona č. 18/2018 Z. z.), požiadavka podpisu (elektronický podpis cez slovensko.sk alebo listinne) a aktuálny formulár na webe ÚOOÚ sa musia overiť; UI má odkázať na oficiálny formulár.
4. **Sviatky 2027+:** `data/holidays-sk.json` má rok 2027 označený ako `provisional`. Pred produkčným vydaním a potom každý rok overiť podľa aktuálneho znenia zákona č. 241/1993 Z. z.
5. **Právna kontrola šablón:** všetky šablóny majú `legalReview.status = "unreviewed"`. Pred verejnou distribúciou ich má skontrolovať právnik pre ochranu osobných údajov. UI v produkčnom builde zobrazuje pri neskontrolovaných šablónach malé upozornenie.
6. **Rozsah šablóny prístupu:** šablóna `pristup_cl15` žiada aj právny základ pri každom účele a konkrétnych príjemcov. Konkrétnych príjemcov podporuje rozsudok C-154/21; právny základ pri každom účele nie je výslovne uvedený v čl. 15 ods. 1 a firma ho môže odmietnuť uviesť. Rozhodnutie o ponechaní je na právnej kontrole.
7. **Rodové tvary:** šablóny používajú tvary typu „zaslal/zaslala“. Neskôr možno doplniť voliteľný údaj v profile a varianty blokov (bez logiky v šablónach).
8. **Licencia projektu** (open source áno/nie, ktorá) — rozhodne vlastník projektu.

## 12. Zdroje
- Nariadenie (EÚ) 2016/679 (GDPR), najmä čl. 7, 12, 15–22, 77.
- EDPB Guidelines 01/2022 on data subject rights – Right of access, verzia 2.0 (2023).
- WP29/EDPB Guidelines on the right to data portability (WP242 rev.01).
- SDEÚ C-154/21 Österreichische Post (2023) — právo poznať konkrétnych príjemcov.
- SDEÚ C-487/21 Österreichische Datenschutzbehörde (2023) — rozsah práva na kópiu.
- SDEÚ C-203/22 Dun & Bradstreet Austria (2025) — vysvetlenie automatizovaného rozhodovania (čl. 15 ods. 1 písm. h).
- Nariadenie Rady (EHS, Euratom) č. 1182/71 — počítanie lehôt.
- Zákon č. 18/2018 Z. z. o ochrane osobných údajov.
- Zákon č. 241/1993 Z. z. o štátnych sviatkoch, dňoch pracovného pokoja a pamätných dňoch (v aktuálnom znení).
- Zákon č. 297/2008 Z. z. (AML), zákon č. 431/2002 Z. z. o účtovníctve — dôvody, prečo výmaz býva odmietnutý.
