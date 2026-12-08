# GDPR asistent

Slovenský sprievodca pre 48 kontaktov a 10 šablón. Používateľ vyberie do osem spoločností, zadá svoje meno a e-mail na odpovede a skontroluje každú žiadosť samostatne. Pri prístupe a prenosnosti návrh obsahuje požiadavku na strojovo čitateľné údaje.

Pre prístup, prenosnosť a námietku proti priamemu marketingu ponúka kontrola aj jeden spoločný e-mail. Do poľa Komu vloží adresu používateľa a kontakty spoločností patria do skrytej kópie (BCC). Spoločný text obsahuje meno a e-mail používateľa bez zákazníckych identifikátorov. Spoločnosti s vlastným postupom, identifikátormi či upraveným textom sa zobrazia samostatne. Pri otvorení v poštovej aplikácii pred odoslaním skontrolujte pole BCC.

## História žiadostí

Zapisovanie je voliteľné. Funkcia ukladá údaje o stave a dátumoch v prehliadači používateľa. Prikladanie žiadosti, zákazníckych údajov a odpovedí do histórie sa nevykonáva automaticky. Otvorenie konceptu ani prijatie poskytovateľom sa nepovažuje za potvrdené odoslanie. Dávku BCC možno označiť ako odoslanú pre vybrané spoločnosti, ich odpovede sa evidujú samostatne. Históriu možno exportovať do CSV alebo vymazať.

## Spustenie

Vyžaduje Node.js 22 alebo novší. Príkaz `npm run dev` spustí pracovný web na lokálnej adrese vypísanej v termináli. Príkaz `npm test` overí šablóny a odoslanie cez simulovaného poskytovateľa. Príkaz `npm run build` pripraví Worker v `dist/server/index.js`.

Samostatný súbor `GDPR_Asistent.html` sa otvorí priamo v prehliadači. Umožňuje pripraviť žiadosti, skopírovať ich alebo otvoriť poštu či oficiálny formulár. Priame odoslanie vyžaduje hostovaný backend.

## Priame odosielanie

Sprievodca je dostupný bez prihlásenia. Pre priame odosielanie používa server 256-bitový kľúč `GDPR_SESSION_KEY` na ochranu identifikátorov v databáze D1 (`DB`). Databáza eviduje limity a stav odoslania bez uloženia textu žiadosti. Lokálny vývoj slúži na náhľad s vypnutým priamym odosielaním.

Hostovaný Worker očakáva overenú identitu z hostingu ChatGPT Sites. Priame odoslanie vyžaduje osobný účet ChatGPT a zhodu jeho e-mailu s adresou na odpovede. Server zostavuje správy zo šablón a uplatňuje limity odoslania. Používateľom upravený text možno poslať z ich poštovej aplikácie. Preview bez nastavených tajomstiev používa funkciu otvorenia poštovej aplikácie.

Na aktiváciu nastavte na hostingu `RESEND_API_KEY` a `GDPR_FROM` pre doménu, ktorú ste overili u poskytovateľa. Správa odchádza z adresy služby. Pole Reply-To a text žiadosti obsahujú overenú adresu používateľa. Prijatie poskytovateľom ešte nepotvrdzuje doručenie. Po prijatí správy poskytovateľom sa rovnaké právo pre daného prevádzkovateľa blokuje 24 hodín. Nejasný výsledok blokuje opakovanie sedem dní a vyžaduje overenie. Poskytovateľ dostáva adresu používateľa, adresu prevádzkovateľa, predmet a obsah žiadosti. Pred aktiváciou pre verejnosť doplňte informácie o prevádzkovateľovi webu a podmienky spracúvania osobných údajov podľa svojho nasadenia.

Kontakty a šablóny sú v `src/data.json`. Zdrojmi sú Slovak_GDPR_Contacts.xlsx a GDPR_Vzory_Ziadosti_SK.txt z 29. 11. 2026. Pri ich zmene použite `python3 src/import_sources.py cesta-k.xlsx cesta-k.txt`. Nové alebo preusporiadané kontakty skontrolujte pred vydaním. Identifikátory slúžia na smerovanie žiadostí v rámci zostavenia.
