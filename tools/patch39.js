// v39 patch (on the v38 page):
//  - game questions on the shop card use the site's field names (typed correct answer)
//  - a choices box in the question editor (optional)
//  - Reports: sales filter for all / shop / website orders
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch-v39.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,70));
  return h.split(from).join(to);
}

// 1) catalogue: questions published with the site's field names, typed answer kept as text
const Q_OLD = String.raw`  var qs=((g.questions||[]).filter(function(q){return String(q.text||'').trim()})).map(function(q){
    return {mapValue:{fields:{id:S(q.id),text:S(q.text),correct:S(q.correct||''),
      image:S(q.image||''),link:S(q.link||'')}}};
  });`;
const Q_NEW = String.raw`  var qs=((g.questions||[]).filter(function(q){return String(q.text||'').trim()})).map(function(q){
    var opts=(q.options||[]).map(function(o){return String(o||'').trim()}).filter(Boolean);
    return {mapValue:{fields:{id:S(q.id),question:S(q.text),correct:S(String(q.correct||'').trim()),
      options:{arrayValue:{values:opts.map(function(o){return {stringValue:o}})}},
      image:S(q.image||''),link:S(q.link||''),
      seconds:{integerValue:'20'},points:{integerValue:'10'},
      active:{booleanValue:q.active!==false}}}};
  });`;
h=rep(h,Q_OLD,Q_NEW,1);

// 2) question editor: optional choices box
const PH_OLD = String.raw`      '<input data-qf="correct" data-qi="'+i+'" type="text"`;
const PH_NEW = String.raw`      '<textarea data-qf="options" data-qi="'+i+'" placeholder="Choices, one per line (optional - leave empty for a typed answer)" style="width:100%;box-sizing:border-box;margin-top:8px;min-height:56px;border-radius:12px;border:1px solid var(--border-subtle,#333);background:var(--bg-elevated,#16161c);color:var(--text-primary,#fff);padding:10px 11px;font:400 13px/1.4 inherit">'+esc((q.options||[]).join('\n'))+'</textarea>'+
      '<input data-qf="correct" data-qi="'+i+'" type="text"`;
h=rep(h,PH_OLD,PH_NEW,1);

const HD_OLD = String.raw`      if(q)q[f]=el.value;`;
const HD_NEW = String.raw`      if(!q)return;
      if(f==='options'){ q.options=String(el.value||'').split('\n').map(function(v){return v.trim()}).filter(Boolean); }
      else q[f]=el.value;`;
h=rep(h,HD_OLD,HD_NEW,1);

const QE_OLD = String.raw`function qEmpty(){ return {id:'q'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),text:'',image:'',link:'',correct:''} }`;
const QE_NEW = String.raw`function qEmpty(){ return {id:'q'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),text:'',options:[],image:'',link:'',correct:''} }`;
h=rep(h,QE_OLD,QE_NEW,1);

// 3) per-question document in the questions collection
const PB_OLD = String.raw`        text:{stringValue:String(x.text||'')}, correct:{stringValue:String(x.correct||'')},
        link:{stringValue:String(x.link||'')}, image:{stringValue:String(x.image||'')},`;
const PB_NEW = String.raw`        question:{stringValue:String(x.text||'')}, correct:{stringValue:String(x.correct||'').trim()},
        options:{arrayValue:{values:(x.options||[]).map(function(v){return String(v||'').trim()}).filter(Boolean).map(function(v){return {stringValue:v}})}},
        link:{stringValue:String(x.link||'')}, image:{stringValue:String(x.image||'')},
        seconds:{integerValue:'20'}, points:{integerValue:'10'}, active:{booleanValue:true},`;
h=rep(h,PB_OLD,PB_NEW,1);

// 4) Reports: sales category filter
const HOOK='[d,f]=(0,Sn.useState)("");';
h=rep(h,HOOK,HOOK+'let[__rc,__sc]=(0,Sn.useState)("all");window.__anRepCat=__sc;window.__anRepGet=function(){return __rc};',1);
const X_OLD='x=(0,Sn.useMemo)(()=>t.invoices.filter(_=>Ta(_)!==0&&Ds(_.date,p.start,p.end)).sort((_,D)=>D.date>_.date?1:-1),[t.invoices,p])';
const X_NEW='x=(0,Sn.useMemo)(()=>t.invoices.filter(_=>Ta(_)!==0&&Ds(_.date,p.start,p.end)&&(__rc==="all"||(__rc==="website"?_.source==="website":_.source!=="website"))).sort((_,D)=>D.date>_.date?1:-1),[t.invoices,p,__rc])';
h=rep(h,X_OLD,X_NEW,1);

// 5) the filter pill
const PILL = String.raw`/* Reports: sales category filter pill (shows while the Reports screen is open) */
(function(){
  var el=document.createElement('div');
  el.id='anRepFilter';
  el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:6px;z-index:9998;display:none;gap:6px;align-items:center;background:var(--bg-elevated,#16161c);border:1px solid var(--border-subtle,#2a2a33);border-radius:14px;padding:5px 6px;box-shadow:0 8px 24px rgba(0,0,0,.5)';
  var KEYS=['all','shop','website'], LABELS=['All sales','Shop only','Website orders'], btns=[];
  KEYS.forEach(function(k,i){
    var b=document.createElement('button');
    b.type='button'; b.textContent=LABELS[i]; b.setAttribute('data-k',k);
    b.style.cssText='border:0;border-radius:10px;padding:7px 11px;font:700 11px/1 inherit;background:transparent;color:var(--text-secondary,#b9b9c6)';
    b.addEventListener('click',function(){ try{ window.__anRepCat && window.__anRepCat(k); }catch(e){} paint(); });
    btns.push(b); el.appendChild(b);
  });
  function paint(){
    var cur='all';
    try{ cur=(window.__anRepGet&&window.__anRepGet())||'all'; }catch(e){}
    btns.forEach(function(b){
      var on=b.getAttribute('data-k')===cur;
      b.style.background=on?'#FF1F8E':'transparent';
      b.style.color=on?'#fff':'var(--text-secondary,#b9b9c6)';
    });
  }
  function tick(){
    var on=String(document.body.textContent||'').indexOf('Business Reports')>=0;
    el.style.display=on?'flex':'none';
    if(on) paint();
  }
  document.body.appendChild(el);
  setInterval(tick,1200); tick();
})();`;
const BODY='</body>';
const bi=h.lastIndexOf(BODY);
if(bi<0) throw new Error('body end not found');
h=h.slice(0,bi)+'<script>'+PILL+'</script>\n'+h.slice(bi);

if(h.indexOf('question:S(q.text)')<0) throw new Error('questions not upgraded');
if(h.indexOf('data-qf="options"')<0) throw new Error('options field missing');
if(h.indexOf('__rc==="website"')<0) throw new Error('reports filter missing');
fs.writeFileSync(out,h);
console.log('v39 patch applied.');
