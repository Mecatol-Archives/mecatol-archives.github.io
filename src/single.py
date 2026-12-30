#!/usr/bin/env python3
"""Writes the single-page version (one address, all views in one page), as used for the Claude artifact.

  python3 src/single.py FOLDER
"""
import base64,collections,json,os,re,shutil,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));O=os.path.abspath(sys.argv[1]);os.makedirs(O+'/b',exist_ok=True)
d=json.load(open(R+'/data.json'));B=collections.defaultdict(dict)
for e in d['items']: e.pop('sl',None)
for i in sorted(set(re.findall(r'"(?:im|pc|lc)": ?"([^"]+)"',json.dumps(d['items'])))):
    n,k=i.split('/');B[n][k]='data:image/webp;base64,'+base64.b64encode(open(f'{R}/p/{i}.webp','rb').read()).decode()
for n,v in B.items(): json.dump(v,open(f'{O}/b/{n}.json','w'),separators=(',',':'))
json.dump(d,open(O+'/data.json','w'),ensure_ascii=False,separators=(',',':'))
shutil.copy(R+'/src/app.html',O+'/index.html');shutil.copy(R+'/src/icons.js',O+'/icons.js')
for f in('manifest.webmanifest','favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable.png','og3.png'): shutil.copy(R+'/'+f,O+'/'+f)
for f in('img','fonts'): shutil.copytree(R+'/'+f,O+'/'+f,dirs_exist_ok=True)
print(len(B),'picture bundles,',len(d['items']),'cards in',O)
