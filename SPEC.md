# GDPR asistent · Podrobná špecifikácia

Aktualizované 8. decembra 2026  
[Produktová dokumentácia](PRODUCT.md) · [Roadmapa](ROADMAP.md) · [Pravidlá práce](AGENTS.md)

## 1. Východisko a status návrhu

R0 opisuje produkt zdokumentovaný 1. decembra 2026. Zdrojový kód, skutočné názvy polí, obsah aktuálneho katalógu a správanie nasadenej verzie treba pred implementáciou porovnať s týmto opisom. Schémy v tomto súbore sú cieľové kontrakty. GDPR-01 až GDPR-08 sú navrhované požiadavky.

Klient vykonáva výber adresátov, generovanie a kontrolu konceptov, odovzdanie pošte alebo formuláru a správu opt-in histórie. Zverejnený katalóg je verziovaný dátový vstup. Správa katalógu a kontrola jeho zdrojov sú oddelené od verejného sprievodcu. Budúca služba na odosielanie je tretí komponent s vlastným oprávnením a prevádzkovým vypínačom. Import a analytika patria do samostatného modulu, prednostne s lokálnym spracovaním.

## 2. Tok a pravidlá základnej verzie R0

| Krok | Vstup a správanie | Výsledok alebo chyba |
|---|---|---|
| Výber adresátov | Výber 1–8 rôznych prevádzkovateľov, vyhľadávanie podľa názvu a odvetvia | Stály identifikátor zachová výber pri zmene poradia. Pri pokuse pridať deviateho zostane výber zachovaný a rozhranie vysvetlí limit. |
| Výber práva | Jeden typ šablóny pre všetkých. Povinné doplňujúce polia určuje šablóna. | Rozhranie vyznačí chýbajúce údaje pri príslušnej spoločnosti a zachová vyplnené hodnoty. |
| Údaje žiadosti | Meno a adresa na odpoveď. Podľa šablóny doplnenia pre konkrétnu spoločnosť. Každá spoločnosť má vlastný náhľad. | Zmena vstupov po ručnej úprave zachová upravený koncept a označí ho na opätovnú kontrolu. |
| Odovzdanie | Individuálny e-mail, spoločný BCC alebo oficiálny postup. Zobraziť cieľ pred akciou. | Pri nemožnosti otvoriť poštu ponúknuť samostatné kopírovanie predmetu, textu a adries podľa režimu. Otvorenie zaevidovať ako pokus. |
| Evidencia | História je predvolene vypnutá a voliteľná. Po zapnutí jeden záznam na prevádzkovateľa a pokus o podanie. | Pred opakovaným použitím zobraziť doterajšie záznamy. Nové podanie vytvorí nové identifikátory. Opakovaná tá istá akcia zachová pôvodné ID. |

### Rozhodnutie o BCC

Do spoločného konceptu zaradiť iba aktívne a pre BCC určené záznamy katalógu, ktoré používajú rovnaký výsledný predmet a text pri práve prístup, prenosnosť alebo námietka proti priamemu marketingu. Skupina má najmenej dve rôzne schránky. Vlastný alebo prepisovaný kontakt, individuálne údaje, ručne upravený koncept, zdieľaná schránka a oficiálny formulár vedú na samostatný tok. Pri nejasnom prekrývaní adries vyčleniť dotknuté položky na individuálnu kontrolu. Pri zmene výberu, textu alebo kontaktu znova vyhodnotiť skupinu a zobraziť rozdelenie pred odovzdaním.

Do `To` vložiť používateľovu adresu, do `Bcc` iba adresy prípustnej skupiny a `Cc` nechať prázdne. Pri generovaní poštového odkazu oddelene validovať adresy a kódovať polia predmetu, tela a BCC. Predmet a adresy nesmú obsahovať riadiace znaky ani nové riadky. Rozhranie musí vysvetliť správne rozloženie adresátov aj pri ručnom kopírovaní. Používateľ môže skontrolovať koncept vo vlastnej pošte pred odoslaním.

## 3. Cieľový dátový model a správanie

| Entita | Povinné údaje | Ďalšie polia a pravidlá |
|---|---|---|
| `CatalogEntry` | `controllerId`, názov, odvetvie, typ kanála, jeho cieľ, oficiálny zdroj, stav, dátum overenia | Typ kanála `dedicatedEmail`, `sharedEmail`, `officialProcedure`. Doplňujúca poznámka a výslovný príznak BCC. Stabilné ID pri zmene kontaktu. Vyradenie položky zachová ID pre históriu. |
| `CatalogVersion` | `versionId`, čas publikácie, súbor záznamov, popis zmien | Zmeny cieľov s predchádzajúcou hodnotou a rozhodnutím editora. Publikovanú verziu sprístupni ako celok. Návrat vydá novú verziu s obnoveným obsahom. |
| `LocalContact` | `localContactId`, názov, kanál a cieľ | Voliteľný odkaz na `controllerId` pri osobnom prepise. Správa výlučne v prehliadači. Osobný prepis má prednosť pri zobrazení a možno ho odstrániť. |
| `Template` | `templateId`, revízia, článok, pravidlá polí, lokalizovaný text, spôsob podania | Určuje oprávnenie na BCC. Šablóny majú nezávislé revízie a právny zdroj. Texty ostávajú odlišné pre prístup a prenosnosť. |
| `RequestDraft` | Dočasné ID, výber šablóny, meno, adresa na odpoveď, samostatné návrhy | Doplňujúce údaje patria konkrétnemu adresátovi. Nový výber, súvisiaci vstup alebo cieľ po individuálnej úprave vyžaduje novú kontrolu. Údaje konceptu zostanú v pracovnej pamäti prehliadača do resetu alebo ukončenia relácie. |
| `HistoryRequest` | `requestId`, stabilný odkaz na prevádzkovateľa alebo vlastný kontakt, zobrazovaný názov, typ žiadosti, kanál, dátum vytvorenia | Voliteľný identifikátor dávky, revízia katalógu, termín pripomenutia, krátka poznámka a známe historické dátumy. Evidovať verziu kanála bez kopírovania e-mailovej adresy alebo formulára do histórie. |
| `HistoryEvent` | `eventId`, `requestId`, typ, čas zápisu, pôvod udalosti | Voliteľný dátum, ku ktorému sa udalosť vzťahuje, a odkaz na opravenú udalosť. Udalosti v exporte usporiadať podľa času zápisu a stabilného poradia pri zhode. |

Používať UTC pre čas udalostí a formát YYYY-MM-DD pre používateľské dátumy. Termíny zobrazovať v lokálnom čase. Denník pozná typy `draftPrepared`, `emailOpenAttempted`, `procedureOpenAttempted`, `sentConfirmed`, `replyReceived`, `reminderChanged`, `closed`, `corrected` a pri migrácii `legacyImported`. Budúci serverový tok pridá samostatné stavy poskytovateľa. Pripomenutie nemá vplyv na stav podania.

Zobrazený stav vznikne zo základného stavu a platných udalostí. Záznam prechádza od pripraveného konceptu, prípadne pokusu o otvorenie kanála, po ručné potvrdenie odoslania, prijatie odpovede a uzavretie. Pri zaznamenaní odpovede bez známeho odoslania zachovať neznámy dátum odoslania. Oprava odkazuje na opravovanú udalosť, zmení odvodený stav a preskúma platnosť na ňu nadväzujúcich záznamov bez domýšľania dátumov. Potvrdenie dávky zapisuje udalosti iba k označeným žiadostiam. Zápis udalosti a zmena stavu musia prebehnúť atómovo. Pri opakovaní používať rovnaký identifikátor udalosti. Overiť súbeh kariet alebo zaviesť transakčné úložisko pred nasadením denníka.

História má verziu schémy. Migruj do nového úložiska po validácii zdrojových záznamov. Pri chybe ponechaj čitateľnú staršiu históriu a umožni export. Pri úspechu musí byť opakovaná migrácia idempotentná. Záznam `legacyImported` zachová pôvodný stav a známe dátumy, bez vytvárania domnelých udalostí. Export CSV pre používateľa obsahuje jeden riadok na žiadosť a voliteľný samostatný CSV export udalostí. Export musí zachovať diakritiku a neutralizovať textové bunky, ktoré tabuľkový procesor môže vykonať ako vzorec. Vymazanie odstráni aplikáciou držanú históriu a denník vrátane migračných kópií.

## 4. Požiadavky a akceptácia

### GDPR-01 · Vlastné kontakty a správa katalógu

Používateľ pridá, opraví alebo odstráni lokálny záznam. Povinný je názov a platná adresa alebo HTTPS odkaz. Pri možnej duplicite sa zobrazí varovanie. Osobný prepis existujúcej položky je viditeľne označený a možno obnoviť katalógovú hodnotu. Ručne zadané kanály používať individuálne. Správca katalógu pridáva, upravuje, schvaľuje alebo vyraďuje záznamy so zdrojom a dátumom overenia pri zachovaní stabilného ID. Správa vyžaduje individuálne oprávnenie správcu.

**Akceptácia.** Osobný prepis prežije obnovu stránky aj výmenu verzie katalógu, dá sa odstrániť a je vylúčený z BCC a priameho odoslania. Vyradenie katalógovej položky ju odstráni z výberu pre nové žiadosti a ponechá čitateľnú históriu.

### GDPR-02 · Automatická kontrola zdrojov

Navrhovaný interval je raz týždenne s ručným spustením. Kontrola používa evidované oficiálne zdroje, eviduje pôvodnú hodnotu, kandidáta, zdroj, dátum a dôvod neistoty. Pri dočasnom výpadku ponechá poslednú schválenú verziu. Správca rozhoduje o zmenách a publikácia je verziovaná. Kontrola nepoužíva testovacie e-maily pre prevádzkovateľov. Ak prebieha serverovo, načítava iba schválené verejné HTTPS zdroje, overuje povolené presmerovania, odmieta interné adresy a obmedzuje čas a veľkosť sťahovania.

**Akceptácia.** Test zahŕňa nezmenený, zmenený, nejednoznačný a nedostupný zdroj. Vydanie sa zmení až schválením. Obnovenie predošlého obsahu sa prejaví v katalógu a história zachová pôvodnú referenciu.

### GDPR-03 · Pomoc s GDPR

Wiki pokrýva výber práva, identitu prevádzkovateľa, formulár a e-mail, overenie totožnosti, rozdiel medzi prístupom a prenosnosťou, lehotu, predĺženie, odpoveď a možnosti pri nečinnosti. Pri základných scenároch prepája pomoc s vhodnou šablónou. Každá téma má oficiálny zdroj a dátum odbornej kontroly.

**Akceptácia.** Používateľ sa od otázok o kópii údajov, prenose a zastavení marketingu dostane na tri primerané šablóny. Obsah rozlišuje čl. 15 a 20, termín pripomenutia od zákonnej lehoty a nasmeruje používateľa na oficiálne informácie k sťažnosti.

### GDPR-04 · História a denník

Implementovať stavový a migračný model v časti 3. Ukladanie je voliteľné. Pozastavenie zastaví automatické záznamy bez straty starších, ktoré používateľ môže zobraziť, upraviť či exportovať. Vymazanie vyžaduje potvrdenie. Obsah správy, identifikátory účtov, adresy a prílohy sa do denníka automaticky neprenášajú.

**Akceptácia.** Po potvrdení dvoch z troch prevádzkovateľov v príslušnej dávke sa zmenia len dva záznamy. Rôzne dátumy odpovede sa zachovajú samostatne. Oprava je dohľadateľná. Opakovanie udalosti, súbeh kariet, obnovenie stránky a migrácia starej histórie nevytvoria duplicitné ani vymyslené udalosti. Po schválenom vymazaní sa história po obnovení nezobrazí.

### GDPR-05 · Vysvetlenia v rozhraní

Sekcia **O aplikácii** vysvetlí rozsah všeobecných informácií. Kontrola konceptu zobrazí reálneho príjemcu a reálny kanál, pri BCC políčka Komu a BCC. Zapnutie histórie vysvetlí ukladanie v aktuálnom prehliadači a vymazanie.

**Akceptácia.** Pred odovzdaním používateľ rozlíši koncept vo vlastnej pošte, oficiálny postup a budúce priame odoslanie. Informácie zodpovedajú implementácii. Vydanie textov prejde slovenskou obsahovou kontrolou.

### GDPR-06 · Pilot odosielania z webu

Východisková dokumentácia uvádza serverovú cestu testovanú so simulovaným poskytovateľom. Pred pilotom potvrdiť skutočné rozhranie, prevádzkový režim a právnu rolu pri spracúvaní údajov. Navrhovaný kontrakt:

| Operácia | Správanie |
|---|---|
| Vytvoriť overenie | Vyžiadať časovo obmedzené overenie kontroly adresy používateľa. Obmedziť pokusy a použiť všeobecné chybové správy. |
| Potvrdiť náhľad a odoslať | Vyžadovať platnú reláciu viazanú na overenú adresu, explicitné potvrdenie náhľadu a kľúč idempotencie. Telo prípustnej žiadosti na serveri znovu zviazať so schváleným katalógovým ID, verziou, kanálom a náhľadom. Pri zmene katalógu vyžiadať novú kontrolu. |
| Zistiť stav | Prístup len pre reláciu viazanú na príslušnú operáciu. Stavy `queued`, `providerAccepted`, `rejected`, `unknown`, prípadne overený `delivered` alebo `bounced`. |
| Spracovať spätnú väzbu | Overiť autenticitu udalosti poskytovateľa a jej príslušnosť k správe. Spracovanie musí tolerovať opakovanie aj zmenu poradia udalostí. |

Server odosiela z overenej domény a používa overenú adresu ako `Reply-To`. Doménu nakonfigurovať na SPF, DKIM a DMARC v súlade s poskytovateľom. Nové priame odosielky povoľovať iba pre výslovne prípustné katalógové kontakty. Pred pilotom zvoliť limity na adresu, sieť a adresáta a schváliť dobu uchovania správ, stavov a logov. Záznam s kľúčom idempotencie a odtlačkom požiadavky rezervovať atómovo pred odovzdaním. Pri rovnakom kľúči a obsahu vrátiť existujúci výsledok. Rovnaký kľúč s iným obsahom odmietnuť. Pri nejasnom výsledku zosúladiť stav s poskytovateľom a automaticky opakovať len pri dokázanej bezpečnosti opakovania. Priamy BCC zapnúť iba po overení možností poskytovateľa. Prvý serverový pilot môže použiť oddelenú správu pre každého adresáta.

**Akceptácia.** Povolené testovacie schránky potvrdia odosielateľa, odpovednú adresu a oddelenie príjemcov. Overiť opakovanie volania, výpadok po odovzdaní, neplatného adresáta, čiastočné zlyhanie, vypnutie nových odoslaní a nejednoznačný stav. Žiadosti o odoslanie na vlastné alebo nepovolené adresy a žiadosti bez overenia zlyhajú na serveri.

### GDPR-07 · Import, ontológia a analytika odpovedí

Prvý prototyp spracuje CSV a JSON po výbere súboru používateľom. Ďalšie formáty vrátane PDF, XLSX a ZIP zaradiť podľa inventára. Súbory spracúvať ako nedôveryhodné dáta. Určiť podporované kódovania, schémy a limity počtu a veľkosti záznamov, zobraziť chyby a nespracované časti. Obsah môže zahŕňať údaje tretích osôb. Prvý návrh používa lokálny import bez prístupu do schránky a bez serverového ukladania surových exportov.

| Vrstva | Minimálne prvky |
|---|---|
| Zdroj a pôvod | Odkaz na prípad a prevádzkovateľa, formát, verzia adaptéra, dátum importu, referencia na zdrojové pole alebo riadok |
| Normalizácia | Kategória údajov, subjekt alebo rola, časový údaj s granularitou, hodnota, jednotka alebo mena, typ udalosti, pôvodná hodnota, kvalita mapovania |
| Ontológia | Jadro pre prevádzkovateľa, účet alebo službu, udalosť, preferenciu alebo súhlas, transakciu a zdroj. Sektorové rozšírenia pre banky, poisťovne, telekomunikácie, energetiku a elektronický obchod. |
| Interpretácia | Oddeliť údaje od prevádzkovateľa, používateľom doplnené údaje a odvodenia. Zachovať neznáme, chýbajúce a nepodporované hodnoty. Zaznamenať verziu pravidla pri odvodení. |
| Analytika | Prehľad účtov a služieb, časové osi, porovnateľné položky a pokrytie odpovede. Porovnania výslovne ukazujú rozsah, pokrytie, obdobie a rozdielne jednotky. |

**Akceptácia.** Syntetické vzorky z aspoň dvoch odvetví prejdú opakovateľným mapovaním. Výsledok sa dá prepojiť so zdrojovým poľom. Nejasný dátum, chýbajúca mena a duplicitný riadok zostanú viditeľné. Súbor mimo limitu sa odmietne s vysvetlením. Používateľ vie údaje odstrániť.

### GDPR-08 · Zdieľanie hodnoty a kryptografia

Výskumná požiadavka. Oddeliť osobný úžitok z prehľadu údajov od sprístupnenia vybraných údajov tretej strane za konkrétne protiplnenie. Preskúmať najmenej tieto otázky: komu vzniká hodnota, ktoré údaje možno právne sprístupniť, aký je účel a doba použitia, aké sú práva ďalších osôb, čo sa dá odvolať a kto nesie zodpovednosť za spracúvanie. Pri technickom návrhu posúdiť šifrovanie pri prenose a uložení, správu kľúčov, podpisovanie dokladov a revokáciu. Blockchain posúdiť len pre preukázanú potrebu spoločného overiteľného záznamu. Osobné údaje ani ich spätne priraditeľné odtlačky na verejný reťazec nepatria.

**Výstup etapy.** Záznam rozhodnutia o zmysle pilotu s porovnaním priamych oprávnení, podpísaných dokladov a distribuovaného záznamu. Každý variant má opísaný účel, dátový tok, možnosť výmazu alebo odvolania, riziko opätovnej identifikácie a náklady.

## 5. Kvalita a vydanie

- Overiť bežný mobilný aj desktopový prehliadač, navigáciu klávesnicou, zrozumiteľné chyby a zachovanie vyplnených údajov. Pri BCC a samostatnom koncepte overiť aspoň dva poštové klienty a ručnú možnosť kopírovania.
- Každá zmena šablóny má test počtu oprávnených adresátov a povinných polí. Každá zmena katalógu overí platný kanál, čas overenia a spätnú čitateľnosť histórie.
- V logoch používať technické identifikátory a kategórie výsledkov. Obsah žiadosti, prílohy a osobné identifikátory v logoch, analytike a chybových hláseniach vynechať. Overiť, že citlivé údaje z konceptu nevstupujú do URL aplikácie ani do vlastnej telemetrie.
- Pred vydaním zaznamenať kontrolované prostredie, verziu aplikácie a katalógu, vykonané scenáre, výsledky a otvorené odchýlky. Pri chybe odosielania vypnúť nové odoslania a zachovať evidenciu rozpracovaných operácií podľa príslušnej retenčnej politiky.

## Podklady a zmeny

- [GDPR v slovenčine, EUR-Lex](https://eur-lex.europa.eu/legal-content/SK/TXT/?uri=CELEX%3A32016R0679)
- [Práva dotknutých osôb, Úrad na ochranu osobných údajov SR](https://dataprotection.gov.sk/sk/dotknute-osoby/prava-dotknutych-osob-slovensko/)
- 8. decembra 2026 · Prvá spoločná špecifikácia pre základný tok, backlog, odosielanie a spracovanie odpovedí.
- 8. decembra 2026 · Pridaný odkaz na [overené zdrojové východisko a výsledky testov](HANDOFF.md). Manuálne porovnanie s produkčným správaním ostáva otvorené.
