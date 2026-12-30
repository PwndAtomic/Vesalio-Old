"""Generate limited human-linked terminology from the Uberon basic OBO distribution.
Usage: python import_uberon.py uberon-basic.obo output.json [path/to/data]
Only labels, exact synonyms, FMA identifiers, is_a relations, and native Uberon definitions.
"""
import json,re,sys,pathlib,html
source,out=sys.argv[1:3]
data=pathlib.Path(sys.argv[3] if len(sys.argv)>3 else 'data')
def norm(s):return re.sub(r'[^a-z0-9]+',' ',s.lower()).strip()
model=set()
for f in data.glob('*.json'):
    x=json.loads(f.read_text())
    if not isinstance(x,dict):continue
    for s in x.get('structures',[]):
        model.update(norm(v) for v in [s.get('latin',''),s.get('dutch',''),*s.get('dutchSynonyms',[])] if isinstance(v,str) and v)
raw=pathlib.Path(source).read_text()
terms={}
for t in raw.split('\n[Term]\n')[1:]:
    def field(key):
        m=re.search(r'^'+key+r': (.*)$',t,re.M)
        return m.group(1).strip() if m else ''
    id,name=field('id'),field('name')
    if not re.fullmatch(r'UBERON:\d+',id) or not name or field('is_obsolete')=='true':continue
    fma=re.findall(r'^xref: FMA:(\d+)',t,re.M)
    synonyms=[html.unescape(x) for x in re.findall(r'^synonym: "([^"]+)" EXACT(?: |$)',t,re.M) if len(x)<100]
    parents=re.findall(r'^is_a: (UBERON:\d+)',t,re.M)
    d=re.search(r'^def: "((?:\\.|[^"\\])*)" \[([^\]]*)\]',t,re.M)
    definition=html.unescape(d.group(1)) if d and re.fullmatch(r'\s*UBERON:[^,\]]+(?:,\s*UBERON:[^,\]]+)*\s*',d.group(2)) else ''
    terms[id]={'id':id,'name':name,'synonyms':list(dict.fromkeys(synonyms))[:10],'fma':list(dict.fromkeys(fma)),'pids':parents,'definition':definition,'human':('subset: human_reference_atlas' in t), 'provenance':d.group(2) if definition else ''}
result=[]
for id,t in terms.items():
    if not(t['human'] or t['fma']):continue
    if not(t['human'] or any(norm(v) in model for v in [t['name'],*t['synonyms']])):continue
    row={k:t[k] for k in ('id','name','synonyms','fma')}
    row['parents']=[{'id':i,'name':terms[i]['name']} for i in t['pids'] if i in terms]
    if t['definition']:row.update(definition=t['definition'],provenance=t['provenance'])
    result.append(row)
result.sort(key=lambda t:t['name'])
pathlib.Path(out).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
print(f'{len(result)} entries, {sum(bool(t.get("definition")) for t in result)} native definitions')
