# Šablóny

- `manifest.json` — premenné, skupiny, ciele (čo vidí laik) a šablóny (zoradené bloky). Schéma: `../schemas/template-manifest.schema.json`.
- `sk/blocks/*.txt` — textové bloky. Jediná syntax: `{{premenna}}`. Pravidlá renderovania: `HANDOVER.md`, sekcia 6.4.

Prehľad šablón:

| id | typ | práva | účel |
|---|---|---|---|
| pristup_cl15 | initial | čl. 15 | prístup a kópia všetkých spracúvaných údajov (+ sektorové doplnky) |
| prenosnost_cl20 | initial | čl. 20 | poskytnutie údajov pochádzajúcich od používateľa v strojovo čitateľnom formáte, voliteľne priamy prenos |
| oprava_cl16 | initial | čl. 16 (+19) | oprava nesprávnych údajov |
| vymaz_cl17 | initial | čl. 17 (+19) | výmaz s výberom dôvodov a požiadavkou na zdôvodnenie čiastočného odmietnutia |
| obmedzenie_cl18 | initial | čl. 18 (+19) | dočasné obmedzenie spracúvania |
| marketing_cl21_2 | initial | čl. 21 ods. 2, čl. 7 ods. 3 | koniec marketingu, odvolanie súhlasov |
| namietka_cl21_1 | initial | čl. 21 ods. 1 | námietka z dôvodu osobitnej situácie |
| automat_cl22 | initial | čl. 22, čl. 15 ods. 1 písm. h) | automatizované rozhodnutie: ľudský zásah, stanovisko, vysvetlenie |
| urgencia | followup | — | nečinnosť po lehote |
| doplnenie | followup | — | neúplná odpoveď |
| odpoved_overenie | followup | — | reakcia na žiadosť o overenie totožnosti |
| podnet_uoou | complaint | čl. 77 | návrh na začatie konania na ÚOOÚ SR (⚠ overiť náležitosti) |

Všetky šablóny majú `legalReview.status = "unreviewed"`. Zmeny textov robí len vlastník projektu (pozri `AGENTS.md`).
