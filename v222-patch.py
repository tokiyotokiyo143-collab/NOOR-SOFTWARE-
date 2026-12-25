import sys
src_path, out_path = sys.argv[1], sys.argv[2]
s = open(src_path, encoding='utf-8', errors='replace').read()

def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, 'v222-patch: expected %d of %r, found %d' % (n, old[:60], c)
    s = s.replace(old, new)

rep("var VER='221';", "var VER='222';")
rep("var PV='221', PB='280';", "var PV='222', PB='281';")

anchor = "window.__anBrands=(function(){try{return JSON.parse(localStorage.getItem('anBrands_'+KEY)||'{}')||{}}catch(e){return{}}})();"
seed = anchor + """
/* v222: the company name lives in each product document. A phone or tablet whose own
   copy has lost it used to publish an empty brand over the good one. Read the names the
   cloud already holds, keep them, and never send an empty brand over one. */
window.__anCloudBrands=(function(){try{return JSON.parse(localStorage.getItem('anCloudBrands_'+KEY)||'{}')||{}}catch(e){return{}}})();
window.__anSeedBrands=async function(){
  try{
    var c=await ctx(); if(!c)return 0;
    var H={'Authorization':'Bearer '+c.tok};
    var m=window.__anCloudBrands||{}, got=0, tok='', pages=0;
    do{
      var u=BASE+'publicShops/'+KEY+'/items?pageSize=300&mask.fieldPaths=brand'+(tok?('&pageToken='+encodeURIComponent(tok)):'');
      var r=await fetch(u,{headers:H});
      if(!r.ok)break;
      var j=await r.json();
      (j.documents||[]).forEach(function(d){
        var id=String(d.name||'').split('/').pop();
        var b=String((((d.fields||{}).brand||{}).stringValue)||'').trim();
        if(id&&b){ m[id]=b; got++ }
      });
      tok=j.nextPageToken||''; pages++;
    }while(tok&&pages<6);
    window.__anCloudBrands=m;
    try{ localStorage.setItem('anCloudBrands_'+KEY,JSON.stringify(m)) }catch(e){}
    return got;
  }catch(e){ return 0 }
};
"""
rep(anchor, seed)
rep("brand:S(it.brand||(window.__anBrands||{})[String(it.id)]||''),",
    "brand:S(it.brand||(window.__anBrands||{})[String(it.id)]||(window.__anCloudBrands||{})[String(it.id)]||''),")
rep("    /* the catalogue index is built after the carry-forward, or its hasPhoto/photoCount\n       would be computed from the empty local copy and published wrong again */\n    var shopBody=buildShop(st,photos);",
    "    /* v222: read the company names the cloud holds before building the index, so a\n       copy that lost them cannot publish an empty brand over a good one. */\n    try{ if(window.__anSeedBrands) await window.__anSeedBrands() }catch(e){}\n    /* the catalogue index is built after the carry-forward, or its hasPhoto/photoCount\n       would be computed from the empty local copy and published wrong again */\n    var shopBody=buildShop(st,photos);")
rep("    var doc={\n      id:fieldOf(String(it.id)),",
    "    /* v222: brand comes from the phone, then its memory of the name, then the cloud copy. */\n    var __bRes=String(it.brand||(window.__anBrands||{})[String(it.id)]||(window.__anCloudBrands||{})[String(it.id)]||'').trim();\n    var doc={\n      id:fieldOf(String(it.id)),")
rep("brand:fieldOf(String(it.brand||(window.__anBrands||{})[String(it.id)]||'')),", "brand:fieldOf(__bRes),")
rep("    };\n    if(web.length){",
    "    };\n    /* v222: an empty brand is never written over one the cloud holds. The field is left\n       out of the write, and the mask names only what is sent, so the record keeps its name. */\n    if(!__bRes&&String((window.__anCloudBrands||{})[String(it.id)]||'').trim()){ try{ delete doc.brand }catch(e){} }\n    if(web.length){")
rep("async function restoreInner(){\n  var st=state(); if(!st)return {restored:0};",
    "async function restoreInner(){\n  var st=state(); if(!st)return {restored:0};\n  try{ if(window.__anSeedBrands) await window.__anSeedBrands() }catch(e){}")

open(out_path, 'w', encoding='utf-8').write(s)
print('v222-patch: wrote', out_path, len(s), 'chars')
