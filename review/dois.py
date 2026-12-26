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
dois=json.load(open('review/doi.json'))
for i in range(0,len(dois),22):
    values=dois[i:i+22]
    time.sleep(1.2)
    try:
        res=fetch('https://api.openalex.org/works',{'filter':'doi:'+'|'.join(values),'per_page':25,'select':'id,doi,title,authorships,publication_year'})
        for item in res['results']:
            doi=item['doi'].lower().removeprefix('https://doi.org/')
            if doi not in values or not item['title'] or len(item['authorships'])>=100:continue
            authors=[[oid(x['author']['id']),x['author']['display_name'],oid(x['author'].get('orcid')),(x['institutions'] or [{}])[0].get('display_name',''),x.get('raw_author_name','')] for x in item['authorships']]
            print('DOI',json.dumps([doi,oid(item['id']),item['title'],authors,item['publication_year']],ensure_ascii=True))
    except Exception as e:
        print('OpenAlex unavailable',type(e).__name__,getattr(e,'code',0))
        break
