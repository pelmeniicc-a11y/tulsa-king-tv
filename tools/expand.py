"""Generate supplemental metadata from local public TVmaze pages and a TMDB movie export.
Usage: python3 tools/expand.py movies.zip pages [extra-pages ...] > TV/expansion.js
"""
from pathlib import Path
import csv,datetime,html,io,json,re,sys,zipfile
root=Path(__file__).resolve().parents[1]/'TV'
def parse(file,name):
 return json.JSONDecoder().raw_decode((root/file).read_text().split('const '+name+'=',1)[1])[0]
def clean(t):return html.unescape(re.sub('<[^>]*>','',t or '')).strip()[:340]
def pic(s):return s if re.fullmatch('/[a-zA-Z0-9]+.jpg',s or '') else None
def parts(s):return [v.strip() for v in s.split(',') if v.strip()][:5]
def num(s):
 try:return float(s or 0)
 except ValueError:return 0
today=datetime.date.today().isoformat()
ids=parse('library.js','mappings')
known={s['id'] for s in parse('library.js','starter')+parse('catalogue.js','additions')}
new={};networks={};guides={}
for path in sorted(p for directory in sys.argv[2:] for p in Path(directory).glob('page[0-9]*') if p.name[4:].isdigit()):
 for s in json.loads(path.read_bytes()):
  imdb=s['externals'].get('imdb')
  k=s['id'];date=s.get('premiered') or ''
  network=(s.get('network') or s.get('webChannel') or {}).get('name')
  if network:networks[k]=network
  if k in known or not date or not s['image'] or not s['summary'] or 'Adult' in s['genres']:continue
  t={f:s[f] for f in ('id','name','premiered','genres','language','rating','averageRuntime','status','type','weight')}
  t.update(image={'medium':s['image']['medium']},externals={'imdb':imdb},summary=clean(s['summary']),networkName=network)
  score=(date>='2023',s['language']=='English',s['weight'],date)
  if imdb in ids:new[k]=(score,t)
  elif date>='2024' and s['language']=='English' and imdb:guides[k]=(score,t)
series=[t for _,t in sorted(new.values(),key=lambda z:z[0],reverse=True)[:14000]]
guides=[t for _,t in sorted(guides.values(),key=lambda z:z[0],reverse=True)[:1800]]
movies={s['movie'] for s in parse('films.js','films')}
pool={};more={}
with zipfile.ZipFile(sys.argv[1]) as z:
 for s in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]),encoding='utf-8-sig')):
  if s['adult']!='False' or not s['id'].isdigit() or not s['title']:continue
  mid=int(s['id']);d=s['release_date'];votes=num(s['vote_count'])
  if not d:continue
  if mid in movies:
   more[mid]=[d,parts(s['keywords']),s['original_language']]
   continue
  if not pic(s['poster_path']) or not s['overview'] or num(s['runtime'])<45 or votes<5 or d>today:continue
  score=(d>='2023',s['original_language']=='en',votes+num(s['popularity']))
  pool[mid]=(score,dict(id='m'+str(mid),movie=mid,name=s['title'],premiered=d,averageRuntime=int(num(s['runtime'])),genres=parts(s['genres']),language=s['original_language'],rating={'average':round(num(s['vote_average']),1)},cast=parts(s['cast']),creator=s['directors'].split(',')[0],summary=clean(s['overview']),posterPath=pic(s['poster_path']),backdropPath=pic(s['backdrop_path']),keywords=parts(s['keywords'])))
films=[x for _,x in sorted(pool.values(),key=lambda z:z[0],reverse=True)[:15000]]
payload=json.dumps([series,films,guides,{x:networks[x] for x in known if x in networks},more],separators=(',',':'),ensure_ascii=False)
print('const expansion=JSON.parse('+json.dumps(payload,ensure_ascii=False)+');')
print(len(series),len(films),len(guides),len(more),file=sys.stderr)
