# GDPR asistent · Produktová dokumentácia

Aktualizované 8. decembra 2026  
Súvisiace dokumenty [Roadmapa](ROADMAP.md) · [Podrobná špecifikácia](SPEC.md) · [Pravidlá práce](AGENTS.md)

## Účel a rozsah

GDPR asistent pomáha ľuďom na Slovensku nájsť kontakt na prevádzkovateľa, pripraviť žiadosť o uplatnenie práv a sledovať, ktoré žiadosti podali a kde dostali odpoveď. Používateľom je dotknutá osoba. Prevádzkovateľ, ktorému žiadosť adresuje, ju vybavuje. Správca produktu udržiava katalóg a šablóny.

Verejná publikácia GDPR asistenta bola 8. decembra 2026 v Sites evidovaná ako aktívna, s poslednou evidovanou verziou 5. Nasledujúci používateľský návod vychádza z produktovej dokumentácie z 1. decembra 2026. Jednotlivé funkcie ani zhodu tejto dokumentácie s verejným nasadením sme pri tomto zápise neoverovali funkčným testom. [Otvoriť GDPR asistent](https://gdpr-asistent-sk.pmsg-9964.chatgpt.site/)

## Ako podať žiadosť

1. Vyhľadajte prevádzkovateľa podľa názvu alebo odvetvia. Zdokumentovaný katalóg má 48 záznamov pre banky, poisťovne, telekomunikácie, energetiku a elektronický obchod. Pri záznamoch nájdete typ kontaktu a oficiálny zdroj.
2. Vyberte najviac osem spoločností a jedno právo pre celú skupinu. Pri inom práve začnite ďalšiu žiadosť.
3. Zadajte meno a e-mail, na ktorý chcete dostať odpoveď. Údaje potrebné pre konkrétnu spoločnosť doplňte len v jej žiadosti. Identifikátor účtu alebo služby dopĺňajte podľa potreby.
4. Skontrolujte adresáta, predmet a znenie. Pri samostatnej žiadosti môžete predmet aj text upraviť. Keď po úprave zmeníte údaje v sprievodcovi, skontrolujte zachovaný text znova.
5. Pri e-mailovom kontakte vyberte **Otvoriť v pošte**. Poštová aplikácia pripraví koncept a odošlete ho v nej. Pri vlastnom postupe prevádzkovateľa skopírujte potrebný text a otvorte jeho oficiálny postup. Ak sa pošta neotvorí, skopírujte predmet a text ručne.
6. Odpoveď príde do vašej pošty alebo kanála, ktorý určí prevádzkovateľ. Priame odoslanie z webu je podľa východiskovej dokumentácie vypnuté. Na prípravu žiadosti netreba účet.

### Jeden koncept pre viac spoločností

Pri prístupe k údajom, prenosnosti a námietke proti priamemu marketingu môžete pripraviť jeden koncept v BCC pre aspoň dva adresáty, ktorým vyhovuje rovnaký text. Pole **Komu** obsahuje vašu adresu a adresy spoločností patria výlučne do poľa **BCC**. Pred odoslaním polia skontrolujte. Zdieľané schránky, vlastné postupy prevádzkovateľov, individuálne údaje a upravené texty sa riešia samostatne.

## Šablóny žiadostí

| Cieľ | GDPR |
|---|---|
| Prístup k údajom a kópia údajov | čl. 15 |
| Oprava alebo doplnenie údajov | čl. 16 |
| Výmaz údajov | čl. 17 |
| Obmedzenie spracúvania | čl. 18 |
| Informácia o príjemcoch, ktorým bola oznámená oprava, výmaz alebo obmedzenie | čl. 19 |
| Prenosnosť údajov | čl. 20 |
| Námietka proti priamemu marketingu | čl. 21 ods. 2 |
| Námietka vzhľadom na konkrétnu situáciu | čl. 21 ods. 1 |
| Preskúmanie automatizovaného rozhodnutia, keď sa uplatní príslušné právo | čl. 22 |
| Odvolanie súhlasu | čl. 7 ods. 3 |

Pri prístupe môžete požiadať o CSV alebo JSON. Pri elektronickej žiadosti o prístup sa kópia spravidla poskytuje v bežne používanej elektronickej forme, pokiaľ nepožiadate inak. Článok 20 priznáva štruktúrovaný, bežne používaný a strojovo čitateľný formát v rozsahu svojej pôsobnosti, najmä pri automatizovanom spracúvaní údajov poskytnutých prevádzkovateľovi, ktoré sa zakladá na súhlase alebo zmluve. Odpoveď závisí od zvoleného práva a okolností žiadosti. [GDPR, články 15 a 20](https://eur-lex.europa.eu/legal-content/SK/TXT/?uri=CELEX%3A32016R0679)

Prevádzkovateľ informuje o opatreniach spravidla najneskôr do jedného mesiaca od prijatia žiadosti. V odôvodnených prípadoch môže lehotu predĺžiť o ďalšie dva mesiace a o predĺžení s dôvodmi informuje v prvom mesiaci. Pri odôvodnených pochybnostiach o totožnosti môže vyžiadať informácie potrebné na jej potvrdenie. Ručné pripomenutie v aplikácii vychádza z dátumu, ktorý zadáte. [GDPR, článok 12](https://eur-lex.europa.eu/legal-content/SK/TXT/?uri=CELEX%3A32016R0679)

## História a súkromie

- **Zapnúť históriu** povolí evidenciu po jednotlivých spoločnostiach v aktuálnom prehliadači. Dávka BCC spája záznamy spoločným identifikátorom.
- Otvorenie konceptu eviduje pokus o otvorenie. Stav **Odoslaná** potvrďte po skutočnom odoslaní. Pri BCC označte iba spoločnosti, ktorým ste žiadosť poslali.
- Stav odpovede evidujte pri každej spoločnosti zvlášť. Nastavený dátum pripomenutia sa zvýrazní v histórii. Zdokumentovaná verzia neposiela upozornenia.
- Históriu môžete exportovať do CSV, pozastaviť jej zapisovanie alebo ju po potvrdení vymazať. Údaje prehliadača sa môžu stratiť po ich vymazaní alebo pri zmene zariadenia. Export zostáva na mieste, kam ho uložíte.
- Do histórie sa automaticky neukladajú e-mailové adresy, obsah žiadostí, identifikátory účtov, odpovede ani prílohy. Do poznámok si zapisujte iba organizačné informácie bez citlivého obsahu. Otvorením konceptu sa jeho údaje odovzdajú poštovej aplikácii.
- GDPR asistent poskytuje všeobecné informácie a pomáha pripraviť žiadosť. Pri otázkach k individuálnemu prípadu využite oficiálne informácie alebo odbornú pomoc. [Úrad na ochranu osobných údajov SR](https://dataprotection.gov.sk/sk/dotknute-osoby/prava-dotknutych-osob-slovensko/)

## Podklady a zmeny

- Východisko k 1. decembru 2026 vrátane opisu katalógu a šablón. [Pôvodná produktová dokumentácia](https://chatgpt.com/library?file_id=libfile_52568d2acae4819187504861bd75134d&account_id=d1b7df1f-161d-4522-b3f7-407664d15568)
- 8. decembra 2026 · Zjednotený návod, stav publikácie a vysvetlenie práv, histórie a formátov.
- 8. decembra 2026 · Dokumentácia bola pridaná do zdrojového repozitára. Zdrojová revízia priradená k verzii Sites 5 a rozsah overenia sú v [odovzdaní](HANDOFF.md).
