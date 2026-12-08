# GDPR asistent · Roadmapa

Aktualizované 8. decembra 2026  
[Produktová dokumentácia](PRODUCT.md) · [Podrobná špecifikácia](SPEC.md) · [Pravidlá práce](AGENTS.md)

## Poradie a podmienky vydaní

Poradie je návrh bez kalendárnych záväzkov. Najbližší cieľ je spoľahlivo pripraviť a evidovať žiadosť v súčasnom režime. Priame odosielanie je samostatný pilot. Práca s odpoveďami je oddelený vývojový smer, ktorého realizáciu podmieňuje dostupnosť vhodných vzoriek a rozhodnutie o spracúvaní údajov.

| Etapa | Stav | Rozsah a závislosti | Podmienka dokončenia |
|---|---|---|---|
| R0 · Základná verzia | Verejná publikácia evidovaná ako aktívna, funkcie prevzaté z dokumentácie | Adresár, šablóny, samostatné koncepty, BCC, oficiálny postup, lokálna história | Zaznamenať verziu nasadenia a skontrolovať ručne základný tok každého kanála a vypnutý serverový režim |
| R1 · Použiteľnosť a evidencia | Navrhnuté · P1 | GDPR-01 vlastné kontakty a správa katalógu, GDPR-03 wiki, GDPR-04 denník, GDPR-05 texty a informácie o súkromí | Akceptácia položiek v špecifikácii, zachovanie staršej histórie, kontrola slovenského obsahu a používateľský test na mobile aj desktope |
| R2 · Údržba katalógu | Navrhnuté · P2 | GDPR-02 kontrola oficiálnych zdrojov, závisí od verzií a schvaľovania v GDPR-01 | Kontrola zdroja, evidovaný návrh zmeny, ručné schválenie, zverejnenie a skúška návratu verzie |
| R3 · Priame odosielanie | Navrhnutý pilot | GDPR-06 overená adresa používateľa, doména odosielateľa, poskytovateľ, bezpečnostný a súkromný režim, vypínač | Skúška s povolenými testovacími schránkami, overené oddelenie príjemcov, stavov, opakovania a potlačenia duplicitnej odosielky |
| R4 · Odpovede a osobná analytika | Prieskum | GDPR-07 lokálny import, pôvod údajov, verziovaná ontológia a analytika, podmienené vhodnými vzorkami | Preukázať reprodukovateľné mapovanie zo syntetických alebo oprávnene získaných vzoriek s viditeľnými neznámymi hodnotami |
| R5 · Dobrovoľné zdieľanie hodnoty | Hypotéza | GDPR-08 záujem, licencie, oprávnenia, odvolanie prístupu, kryptografia a posúdenie potreby blockchainu | Rozhodnutie o ďalšom postupe s doloženým dopytom a posúdením právnych, bezpečnostných a ekonomických podmienok |

## Nasledujúca práca

1. Manuálne overiť R0 proti publikácii. Zdrojový kód bol priradený k uloženej verzii Sites 5, pozri [odovzdanie](HANDOFF.md).
2. Pripraviť GDPR-04 nad aktuálnou schémou histórie a uložiť syntetické vzorky staršej verzie. GDPR-01 môže prebiehať súbežne po dohode o identifikátoroch katalógu a histórie.
3. GDPR-03 a GDPR-05 pripraviť spoločne so slovenskou obsahovou kontrolou. Texty o odoslaní a údajoch overiť proti skutočnému toku.
4. Pred R2 určiť vlastníka katalógu a postup schvaľovania. Pred R3 rozhodnúť o poskytovateľovi, právnej roli prevádzky nástroja a rozsahu pilotu. R4 začína inventárom formátov a oprávnení k vzorkám.

## Ako vyhodnotiť postup

- **R0 a R1.** Pozorovať, či účastník nájde prevádzkovateľa, vyberie správny kanál, rozlíši koncept od podania a zaznamená odpoveď konkrétnej spoločnosti po čiastočnom potvrdení BCC.
- **R2.** Sledovať podiel záznamov s dostupným oficiálnym zdrojom, vek overenia a čas od zachytenia zmeny po schválenie.
- **R3.** Sledovať duplicitné odoslania, nejasné stavy pri výpadku, vrátené správy a oddelenie adresátov. Prijatím poskytovateľom sa meria odovzdanie správy poskytovateľovi. Potvrdenie doručenia sleduj samostatne, ak ho poskytovateľ sprístupňuje.
- **R4.** Sledovať pokrytie mapovania, podiel neurčených hodnôt a dohľadateľnosť pôvodu výsledkov. Prvé meranie slúži ako východisko pre ciele. Použi syntetické testy alebo dobrovoľný výskum primeraný citlivosti dát.

## Podklady a zmeny

- Položky GDPR-01 až GDPR-05 nadväzujú na existujúci backlog. GDPR-06 až GDPR-08 formalizujú ďalšie produktové témy. [Pôvodný backlog](https://chatgpt.com/library?file_id=libfile_cefe2f60c59881918ea4cbe6f2f74da3&account_id=d1b7df1f-161d-4522-b3f7-407664d15568)
- 8. decembra 2026 · Zaznamenané poradie vydaní, ich závislosti, podmienky dokončenia a otvorené rozhodnutia.
- 8. decembra 2026 · Doplnené priradenie zdrojového kódu k verzii Sites 5 a otvorené manuálne overenie R0.
