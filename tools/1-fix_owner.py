import json,subprocess,urllib.request,urllib.error,time
PROJ='annoor-mobile-service-point'
SHOP='annoormobileservice@gmail.com'
TOK=subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
BASE=f'https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents'
def req(url,body=None,method=None):
    for a in range(5):
        try:
            r=urllib.request.Request(url,data=json.dumps(body).encode() if body is not None else None,
                headers={'Authorization':'Bearer '+TOK,'Content-Type':'application/json'},
                method=method or ('POST' if body is not None else 'GET'))
            return json.load(urllib.request.urlopen(r))
        except urllib.error.HTTPError as e:
            if e.code in (429,500,502,503) and a<4: time.sleep(1.5*(a+1)); continue
            raise
def list_docs(coll):
    out=[];tok=None
    while True:
        j=req(BASE+'/'+collections_docs(coll)+('?pageToken='+tok if tok else ''))
        out+=j.get('documents',[]); tok=j.get('nextPageToken')
        if not tok: break
    return out
def collections_docs(c): return c
COLLS=['items','invoices','purchases','parties','shopDays','expenses','cashBankTxns','ownerCosts','users','authorizedUsers']
total=0
for coll in COLLS:
    docs=list_docs(coll)
    writes=[]
    for d in docs:
        f=d.get('fields',{})
        name=d['name']
        oe=(f.get('ownerEmail',{}) or {}).get('stringValue')
        ae=[v.get('stringValue') for v in ((f.get('allowedEmails',{}) or {}).get('arrayValue',{}) or {}).get('values',[])]
        new_ae=[SHOP]
        for x in ae:
            if x and x.lower()!=SHOP: new_ae.append(x)
        need=[]
        if oe!=SHOP: need.append('ownerEmail')
        if sorted([x.lower() for x in ae if x])!=sorted([x.lower() for x in new_ae]): need.append('allowedEmails')
        if not need: continue
        fields={}
        if 'ownerEmail' in need: fields['ownerEmail']={'stringValue':SHOP}
        if 'allowedEmails' in need: fields['allowedEmails']={'arrayValue':{'values':[{'stringValue':x} for x in new_ae]}}
        writes.append({'update':{'name':name,'fields':fields},'updateMask':{'fieldPaths':need}})
    for i in range(0,len(writes),200):
        req(BASE+':commit',{'writes':writes[i:i+200]})
    print(f'{coll}: {len(docs)} docs, {len(writes)} rewritten',flush=True)
    total+=len(writes)
print('TOTAL REWRITTEN',total,flush=True)
print('--- verify',flush=True)
for coll in COLLS:
    docs=list_docs(coll)
    bad=[d for d in docs if ((d.get('fields',{}).get('ownerEmail',{}) or {}).get('stringValue'))!=SHOP]
    print(f'{coll}: {len(docs)} docs, {len(bad)} still with another ownerEmail',flush=True)
for p in ['shopConfig/main','users/usr_owner','authorizedUsers/usr_owner']:
    j=req(BASE+'/'+p); f=j.get('fields',{})
    def g(k):
        v=f.get(k,{}) or {}
        if 'stringValue' in v: return v['stringValue']
        return [x.get('stringValue') for x in (v.get('arrayValue',{}) or {}).get('values',[])]
    print(p,'ownerEmail=',g('ownerEmail'),'email=',g('email'),'allowedEmails=',g('allowedEmails'),flush=True)
print('DONE',flush=True)
