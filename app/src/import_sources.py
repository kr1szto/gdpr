"""Convert the two supplied source artifacts into the web app catalog."""
import json
import re
import sys
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

xlsx, templates_path = map(Path, sys.argv[1:])
namespace = {'x': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
sectors = {'Banking': 'Banky', 'Insurance': 'Poisťovne', 'Telecom': 'Telekomunikácie',
           'Energy': 'Energetika', 'E-commerce': 'E-shopy'}
routes = {
    'Alza.sk': 'https://www.alza.sk/privacy-policy#',
    'O2': 'https://www.o2.sk/podpora/centrum-podpory/ako-nakupovat/ochrana-sukromia/osobne-udaje',
}
notes = {
    'O2': 'E-mail v zdroji slúži na overenie pri zmene zmluvných údajov. Postup si vyberte podľa konkrétneho práva.',
    'Alza.sk': 'Prihláste sa do účtu Moja Alza alebo použite formulár pre osobné údaje uvedený v zásadách.',
    'mBank': 'Pri niektorých podaniach banka žiada použiť e-mail registrovaný v mBank.',
    'Allianz – Slovenská poisťovňa': 'Oficiálny formulár pri elektronickom podaní uvádza podpísanú naskenovanú prílohu.',
    'ČSOB / former 365.bank and Poštová banka': 'ČSOB je od 1. novembra 2026 nástupníkom 365.bank vrátane Poštovej banky.',
    'Východoslovenská distribučná': 'Zdroj uvádza tento kontakt pre obchodných partnerov. Overte postup pre svoju službu.',
    'Muziker': 'Citované dokumenty sa týkajú vernostného programu a newslettera.',
    'Kaufland Global Marketplace': 'Kontakt patrí online trhovisku. Kamenné predajne majú vlastný kontakt.',
    'Tesco': 'Citovaný kontakt sa vzťahuje na Tesco Hneď.',
    'Decathlon': 'Citovaný kontakt je uvedený pri ochrane osobných údajov v súvislosti s používaním webu.',
}
names = {'ČSOB / former 365.bank and Poštová banka': 'ČSOB / bývalá 365.bank a Poštová banka',
         'NAY / former DATART Slovakia': 'NAY / bývalý DATART'}
with ZipFile(xlsx) as archive:
    strings = [''.join(e.itertext()) for e in ET.fromstring(archive.read('xl/sharedStrings.xml'))]
    sheet = ET.fromstring(archive.read('xl/worksheets/sheet1.xml'))
    catalog = []
    for row in sheet.findall('.//x:row', namespace):
        if int(row.get('r')) < 5:
            continue
        record = {}
        for cell in row.findall('x:c', namespace):
            value = cell.findtext('x:v', namespaces=namespace)
            if value is not None:
                record[re.match('[A-Z]+', cell.get('r')).group()] = strings[int(value)] if cell.get('t') == 's' else value
        if 'C' not in record:
            continue
        name = record['C']
        route = 'official' if name in routes else 'request' if record['F'].startswith('Rights requests') else 'privacy'
        catalog.append(dict(
            id=f'c{len(catalog)+1}', sector=sectors[record['A']], name=names.get(name,name),
            controller=record['D'], email='' if route == 'official' else record.get('E', ''),
            route=route, source=routes.get(name,record['H']).rstrip('#'),
            note=notes.get(name,''), secondary=record.get('I','')
        ))

goals = [
    ('access','Chcem kópiu svojich údajov','Prístup k osobným údajom','15',None),
    ('correct','Chcem opraviť nesprávny údaj','Oprava údajov','16',('Čo je nesprávne?', 'Aký je správny údaj?')),
    ('erase','Chcem vymazať údaje','Výmaz údajov','17',('Ktoré údaje?', 'Prečo žiadate o výmaz?')),
    ('restrict','Chcem dočasne obmedziť používanie údajov','Obmedzenie spracúvania','18',('Ktoré údaje a na aký účel?', 'Prečo žiadate o obmedzenie?')),
    ('recipients','Chcem vedieť, komu oznámili zmenu','Informácia o príjemcoch','19',('Aké opatrenie ste žiadali?', 'Dátum alebo číslo pôvodnej žiadosti')),
    ('portability','Chcem preniesť svoje údaje','Prenosnosť údajov','20',None),
    ('marketing','Nechcem dostávať reklamu','Námietka proti priamemu marketingu','21 ods. 2',None),
    ('object','Namietam používanie svojich údajov','Námietka vzhľadom na konkrétnu situáciu','21 ods. 1',('Proti čomu namietate?', 'Čím sa vás to konkrétne dotýka?')),
    ('automated','Chcem, aby rozhodnutie preskúmal človek','Automatizované rozhodnutie','22',('Ktorého rozhodnutia sa to týka?', 'Aký vplyv na vás má?')),
    ('consent','Chcem odvolať súhlas','Odvolanie súhlasu','7 ods. 3',('Ktorý súhlas odvolávate?', 'Kde a kedy ste ho udelili?')),
]
source = templates_path.read_text()
sections = re.split(r'^## (?:\d+\. |Odoslanie a lehota)', source, flags=re.M)[1:11]
templates = []
for (key, title, short, article, fields), section in zip(goals, sections, strict=True):
    match = re.search(r'^\*\*Predmet\*\* – ([^\n]+)\n\n(.+)',section,flags=re.M|re.S)
    subject, body = match.groups()
    templates.append(dict(id=key,title=title,short=short,article=article,fields=fields,
                          subject=subject.strip(),body=body.strip()))
assert len(catalog) == 48 and len(templates) == 10
Path('src/data.json').write_text(json.dumps(dict(contacts=catalog, templates=templates, date='29. 11. 2026'), ensure_ascii=False, indent=2)+'\n')
