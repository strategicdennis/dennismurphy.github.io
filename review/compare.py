"""Review candidates only. Require title and first surname and reconcile by DOI."""
import json, re, sys, time, unicodedata, urllib.request, urllib.parse, urllib.error
def norm(s):
    return re.sub(r'[\W_]+','', ''.join(c for c in unicodedata.normalize('NFKD',s.lower()) if not unicodedata.combining(c)))
def fetch(base,params):
    url=base+'?'+urllib.parse.urlencode(params)
    req=urllib.request.Request(url,headers={'User-Agent':'AuditBibliography/1.0 (https://dennismurphy.xyz)'})
    with urllib.request.urlopen(req,timeout=10) as response:
        return json.load(response)
def oid(s):
    return (s or '').split('/')[-1]
matches={}
err=0
start=time.time()
items=json.load(open('review/titles.json'))
lo,hi=map(int,sys.argv[1].split('-'))
for i in range(lo,hi):
    if time.time()-start>510 or err>=5: break
    title,who=items[i]
    try:
        time.sleep(.29)
        res=fetch('https://api.crossref.org/works',{'query.title':title,'query.author':who,'rows':4,'select':'title,subtitle,DOI,author,published'})
        err=0
        possible={}
        for w in res['message']['items']:
            a=w.get('author',[])
            t=' '.join(w.get('title',[]))
            if not a or not t or norm(a[0].get('family','')).split() != norm(who).split():continue
            if norm(title) not in [norm(t),norm(t+' '+' '.join(w.get('subtitle',[])))]: continue
            if len(a)>125 or any(not x.get('family') or not x.get('given') for x in a):continue
            names=[[x['given'].strip()+' '+x['family'].strip(),oid(x.get('ORCID')), (x.get('affiliation') or [{}])[0].get('name','')[:125]] for x in a]
            possible[tuple(norm(x[0]) for x in names)]=[w['DOI'].lower(),w.get('published',{}).get('date-parts',[[None]])[0][0],names]
        if len(possible)==1:
            matches[i]=next(iter(possible.values()))
            print('Crossref',json.dumps([i,*matches[i]],ensure_ascii=True))
    except Exception as e:
        print('Crossref unavailable',type(e).__name__,getattr(e,'code',0))
        err+=1
        if getattr(e,'code',0) in [401,403,429]:break
print('Scanned',lo,i+1,len(matches))
pairs=list(matches.items())
for start in range(0,len(pairs),15):
    part=pairs[start:start+15]
    try:
        time.sleep(1)
        works=fetch('https://api.openalex.org/works',{'filter':'doi:'+'|'.join(v[0] for i,v in part),'select':'id,doi,title,authorships','per_page':20})['results']
        for work in works:
            for i,(doi,y,a) in part:
                if (work.get('doi') or '').lower()!='https://doi.org/'+doi:continue
                authors=[[oid(x['author']['id']),x['author']['display_name'],oid(x['author'].get('orcid')),(x['institutions'] or [{}])[0].get('display_name','')] for x in work['authorships']]
                print('OpenAlex',json.dumps([i,oid(work['id']),authors],ensure_ascii=True))
    except Exception as e:
        print('OpenAlex unavailable',type(e).__name__,getattr(e,'code',0))
        break
