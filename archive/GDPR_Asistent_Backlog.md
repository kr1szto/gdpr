# GDPR asistent – produktový backlog

**Stav k 1. decembru 2026.** [Živá aplikácia](https://gdpr-asistent-sk.pmsg-9964.chatgpt.site/) už obsahuje 48 kontaktov, 10 šablón, prípravu e-mailu v BCC a voliteľnú históriu v prehliadači s exportom CSV. Priame odosielanie z webu je vypnuté. Backlog nadväzuje na [produktovú dokumentáciu](https://chatgpt.com/library?file_id=libfile_52568d2acae4819187504861bd75134d&account_id=d1b7df1f-161d-4522-b3f7-407664d15568). Poradie je návrh pre najbližšie vydanie.

| ID | Priorita | Položka | Východisko |
|---|---|---|---|
| GDPR-01 | P1 | Ručné pridávanie a úprava adresátov | Aplikácia používa dodaný katalóg |
| GDPR-02 | P2 | Automatická kontrola a obnova katalógu | Kontakty majú oficiálne zdroje, aktualizácia je ručná |
| GDPR-03 | P1 | Základná GDPR wiki pre laikov | Šablóny a odkaz na úrad sú dostupné |
| GDPR-04 | P1 | História a denník udalostí | Aplikácia ukladá aktuálny stav žiadosti |
| GDPR-05 | P1 | Stručné upozornenie a vysvetlenie rozsahu | Pracovné znenie nižšie |

## GDPR-01 · Ručné pridávanie a úprava adresátov

**Výsledok.** Používateľ môže doplniť firmu, ktorá v katalógu chýba, alebo použiť vlastný kontakt pre existujúcu firmu. Správca môže opraviť zdieľaný katalóg.

**Akceptačné kritériá**

- Sprievodca ponúkne **Pridať vlastného adresáta** s názvom firmy a e-mailom alebo odkazom na oficiálny postup. Pri uložení kontroluje formát adresy alebo odkazu a upozorní na možnú duplicitu.
- Vlastné kontakty aj vlastné úpravy možno upraviť či odstrániť. Ukladajú sa v prehliadači a sú označené **Vlastný kontakt · neoverený katalógom**. Aktualizácia katalógu ich neprepíše. Pri úprave existujúceho kontaktu zostane dostupný návrat k údaju z katalógu.
- Pred odoslaním je viditeľný použitý e-mail alebo formulár. Vlastné e-mailové kontakty sa použijú v samostatných konceptoch vo vlastnej pošte. Automatické zaradenie do BCC a serverové odosielanie ostanú vyhradené pre kontakty, ktoré spĺňajú pravidlá katalógu.
- Správca môže záznam pridať, opraviť alebo vyradiť bez zmeny jeho identifikátora. Pri každom zázname sa eviduje typ kontaktu, zdroj, dátum overenia a stav.

## GDPR-02 · Automatická kontrola a obnova katalógu

**Výsledok.** Pravidelná kontrola oficiálnych zdrojov pripraví návrhy zmien. Správca pred zverejnením overí zmeny, ktoré ovplyvňujú doručenie žiadostí.

**Akceptačné kritériá**

- Navrhovaný interval je raz týždenne s možnosťou spustiť kontrolu ručne. Kontrola používa uložené oficiálne zdroje a hlási nový alebo zmenený kontakt, zmenu postupu, nedostupný zdroj a prípad, ktorý nevie spoľahlivo vyhodnotiť.
- Návrh ukáže pôvodnú hodnotu, novú hodnotu, zdroj a dátum kontroly. Správca môže zmenu schváliť alebo zamietnuť. Výpadok stránky alebo nejednoznačný výsledok ponechá v aplikácii posledný overený kontakt a označí ho na preverenie.
- Po schválení sa zverejní verzia katalógu s prehľadom zmien. Správca môže obnoviť predchádzajúcu verziu. Historické žiadosti si zachovajú odkaz na kontakt alebo verziu katalógu použitú pri podaní.
- Test pokrýva nájdenú zmenu, nedostupný zdroj, zdieľanú schránku a vlastný kontakt používateľa. Kontaktné adresy sa počas kontroly overujú podľa zdrojov bez odosielania testovacích e-mailov.

## GDPR-03 · Základná GDPR wiki pre laikov

**Výsledok.** Človek si podľa situácie vyberie správny postup a zo sprievodcu sa dostane priamo na vhodnú šablónu.

**Akceptačné kritériá**

- Sekcia **Pomoc s GDPR** pokrýva, koho osloviť, ktoré právo vybrať, ako podať žiadosť, čo znamená overenie totožnosti, čo môže prísť v odpovedi a ako postupovať pri neúplnej odpovedi alebo bez odpovede.
- Vysvetlenia používajú otázky a jednoduché príklady, napríklad „Chcem kópiu údajov“, „Chcem zastaviť reklamu“ a „Chcem preniesť údaje“. Kde je to možné, z článku sa dá otvoriť sprievodca s predvolenou šablónou.
- Stránka o formátoch vysvetlí rozdiel medzi kópiou údajov a prenosnosťou. Informácie o lehotách, výnimkách a sťažnostiach majú oficiálny zdroj.
- Každá téma má dátum poslednej vecnej kontroly a odkaz na relevantný zdroj. Texty sú po slovensky a pred zverejnením prejdú odbornou kontrolou. Základ na overovanie je [Úrad na ochranu osobných údajov SR](https://dataprotection.gov.sk/sk/dotknute-osoby/prava-dotknutych-osob-slovensko/).

## GDPR-04 · História a denník udalostí

**Výsledok.** Používateľ vidí aktuálny stav aj časový sled udalostí. Pri jednej dávke BCC sleduje každý výsledok samostatne.

**Akceptačné kritériá**

- Pre každú žiadosť sa eviduje prevádzkovateľ, typ žiadosti, použitý kanál, dátum a prípadný identifikátor dávky. Denník rozlišuje prípravu konceptu, pokus o otvorenie pošty či formulára, potvrdenie odoslania používateľom, zaznamenanie odpovede a uzavretie. Pri budúcom priamom odoslaní sa prijatie poskytovateľom zobrazí ako samostatná udalosť.
- Používateľ môže pri BCC potvrdiť iba vybrané spoločnosti. Odpoveď alebo zmena termínu pri jednej firme nezmení stav ostatných. Oprava omylu je zaznamenaná ako ďalšia udalosť.
- Spracovanie tej istej udalosti dvakrát nepridá duplicitnú položku. Predošlé záznamy sa pri zavedení denníka zachovajú s pôvodnými známymi stavmi a dátumami.
- História aj denník zostanú voliteľné a uložené v prehliadači. Používateľ ich vie exportovať a vymazať. Text žiadosti, údaje účtu a prijaté prílohy sa automaticky nepridávajú. Termín pripomenutia sa nastavuje ručne a zvýrazní sa v aplikácii.
- Testy pokryjú čiastočné potvrdenie BCC, odpovede v rôznych dňoch, obnovenie po načítaní stránky, opakovanú udalosť a zachovanie starších záznamov.

## GDPR-05 · Upozornenie a vysvetlenie rozsahu

**Výsledok.** Používateľ pred odoslaním rozumie tomu, čo aplikácia pripravuje, čo musí potvrdiť sám a kde dostane odborné informácie.

**Navrhované znenie**

> GDPR asistent poskytuje všeobecné informácie a pomáha pripraviť žiadosť. Neposkytuje právne poradenstvo. Pred odoslaním si skontrolujte adresáta, text a pokyny prevádzkovateľa. Pri otázkach k vašej konkrétnej situácii využite oficiálne informácie alebo odbornú pomoc.

**Akceptačné kritériá**

- Stručný text je dostupný v časti **O aplikácii**. Pri kontrole žiadosti sa zobrazí krátka výzva na kontrolu adresáta a textu. Pri BCC výzva spomenie skrytú kópiu.
- Informácia o uložení histórie je pri jej zapínaní. Režim odoslania je pri príslušnom tlačidle zrozumiteľný, vrátane rozdielu medzi vytvorením konceptu a jeho odoslaním.
- Znenie prejde odbornou kontrolou pred verejným vydaním. Kontrola posudzuje najmä očakávania používateľa v súvislosti s doručením, odpoveďou a formátom poskytnutých údajov.
