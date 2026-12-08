# GDPR Tool

## Práca s dokumentáciou

- Pred každou produktovou, technickou alebo prevádzkovou úlohou si prečítaj [produktovú dokumentáciu](PRODUCT.md), [roadmapu](ROADMAP.md) a relevantné časti [podrobnej špecifikácie](SPEC.md). Over, ktorá verzia produktu a prostredie sú predmetom úlohy.
- Pri návrhu zmeny identifikuj dotknuté požiadavky podľa ID. Ak sa zámer a implementácia rozchádzajú, najprv zisti, či ide o plánovanú zmenu, chybu alebo neaktuálny opis. V dokumentácii výslovne odlíš overený stav, zdokumentované východisko a návrh.
- Dokumentáciu aktualizuj počas práce a dokonči ju spolu so zmenou. Používateľský tok, limity, podpora a spracúvanie údajov patria do PRODUCT.md. Priority, závislosti a stav vydania patria do ROADMAP.md. Pravidlá, modely, rozhrania, migrácie a akceptačné kritériá patria do SPEC.md. Spoločný dopad zaznamenaj vo všetkých dotknutých dokumentoch.
- Pred dokončením porovnaj dokumentáciu s implementáciou a výsledkami overenia. Pri zmene dokumentu uprav dátum a zapíš významnú zmenu do jeho záznamu zmien. Nasadenie alebo produkčné overenie zaznamenaj až po získaní dôkazu, vrátane prostredia a dátumu. Pri úlohe bez dopadu na dokumentáciu stačí overiť jej súlad a uviesť to v odovzdaní.
- Ak zdrojový kód žije inde, pracuj s touto sadou ako s jedným celkom a v odovzdaní prepoj zmenu kódu a súvisiacu zmenu dokumentácie. Ak sa sada presunie do zdrojového repozitára, ďalšia údržba prebieha tam a presun sa zaznamená. Pri nedostupnej dokumentácii zreteľne uveď, ktorú aktualizáciu nebolo možné uložiť.
- Používaj syntetické príklady. Do dokumentácie, testovacích dát a záznamov o overení nevkladaj reálne žiadosti, identifikátory osôb, odpovede prevádzkovateľov ani prihlasovacie údaje.

## Práca v repozitári

- Na začiatku si prečítaj [odovzdanie](HANDOFF.md). Aktuálny zdroj webu je v `app/`. Staršie návrhy a exporty slúžia ako historické podklady.
- Po zmene aplikácie spusti `npm test` z priečinka `app/`. Doménové podklady na import kontaktov a vzorov sú v `data/source/`.
- Zdrojový kód a príslušné aktualizácie dokumentácie udržiavaj spolu v tomto repozitári.
