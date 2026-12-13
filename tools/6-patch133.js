// v133: five changes only; the bottom bar keeps its seven words.
//  1. the two Home action cards keep their arrow at the right edge (the equal-height rule was
//     turning them into column flex boxes)
//  2. the bottom navigation takes its labels from the same language map as the Menu sheet
//  3. the word "Bulk" is gone from the places where it names his action on a purchase
//  4. the cloud-data guard no longer trips on a plain settings merge and no longer reloads the page
//  5. one bottom bar (opaque, nothing bleeding through it) and one search box: the Search slot opens
//     the app's own search screen and the old floating search bar is switched off
// Anchored edits only: every anchor must appear exactly the expected number of times.
const fs=require('fs');
const [,,inp,out]=process.argv;
let h=fs.readFileSync(inp,'utf8');
const reloadsBefore=h.split('location.reload()').length-1;
let counts={};
function rep(name,from,to,expect){
  const n=h.split(from).length-1;
  counts[name]=n;
  const want=expect===undefined?1:expect;
  if(n!==want)throw new Error('anchor '+name+' count '+n+' expected '+want);
  h=h.split(from).join(to);
}

/* ---- 1. the arrow stays at the right edge on Add Service and Expenses ---- */
/* the equal-height rule below makes every .glass-card-glow child of a grid a column flex box,
   which is what pushed the arrow onto a second row; the quick-action row is exempted */
rep('css-row-fix',
  "'#root main .grid{align-items:stretch}',",
  "'#root main .grid{align-items:stretch}',\n    '#root main section[aria-label=\"Highlighted Quick Actions\"]>button[type=\"button\"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between}',");

rep('css-bar-and-search',
  "'#root main section[aria-label=\"Highlighted Quick Actions\"]>button[type=\"button\"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between}',",
  "'#root main section[aria-label=\"Highlighted Quick Actions\"]>button[type=\"button\"]{display:flex;flex-direction:row;align-items:center;justify-content:space-between}',\n    '#root main nav.fixed.bottom-0{background:var(--bg-app)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;padding-left:4px;padding-right:4px}',\n    '@media (max-width:1023px){#root main{padding-bottom:5.5rem!important}}',\n    '#an5-bar,#an5-res{display:none!important}',");

rep('search-slot',
  'onClick:()=>{window.__anSearch&&window.__anSearch()},"aria-label":"Search"',
  'onClick:()=>aa("search"),"aria-label":"Search"');


/* ---- 2. one label map for the bottom navigation ---- */
rep('nav-dash','{id:"dashboard",label:"Home",icon:df}','{id:"dashboard",label:ql(Ia,"dashboard"),icon:df}');
rep('nav-sales','{id:"sales",label:"Sales",icon:Aa}','{id:"sales",label:ql(Ia,"sales"),icon:Aa}');
rep('nav-items','{id:"items",label:"Stock",icon:ri}','{id:"items",label:ql(Ia,"items"),icon:ri}');
rep('nav-repairs','{id:"repairs",label:"Service",icon:gn}','{id:"repairs",label:ql(Ia,"repairs"),icon:gn}');
rep('nav-reports','{id:"reports",label:"Reports",icon:_l}','{id:"reports",label:ql(Ia,"reports"),icon:_l}');
rep('nav-search',
  'children:"Search"})]}),(0,ne.jsx)("button",{type:"button",onClick:()=>et(!0),',
  'children:ql(Ia,"search")})]}),(0,ne.jsx)("button",{type:"button",onClick:()=>et(!0),');

/* the seven words stay exactly as they read today: pin the English side of the map */
rep('nav-words-en',
  '{nav_dashboard:"Home",nav_items:"Items",nav_search:"Search",nav_sales:"Billing",nav_repairs:"Repairs",',
  '{nav_dashboard:"Home",nav_items:"Stock",nav_search:"Search",nav_sales:"Sales",nav_repairs:"Service",');

/* ---- 3. "Bulk" only where it named his action on a purchase ---- */
rep('bulk-quick-create','subtitle:"Bulk supplier bill & stock in"','subtitle:"Supplier bill & stock in"');
rep('bulk-tile','subtitle:"Bulk Stock In"','subtitle:"Stock In"');
rep('bulk-title','children:"Purchases & Bulk Stock In"','children:"Purchases & Stock In"');
rep('bulk-btn-new','"New Bulk Purchase"','"New Purchase"',2);
rep('bulk-btn-create','"Create Bulk Purchase"','"Create Purchase"');
rep('bulk-btn-add','"Add Bulk Purchase"','"Add Purchase"');
rep('bulk-btn-plain','"Bulk Purchase"','"Purchase"');

/* ---- 4. the guard warns, it does not reload, and a plain settings merge is not a trip ---- */
rep('guard-no-reload','setTimeout(function(){location.reload();},1500);','');
rep('guard-text',
  '"Cloud data not loaded - not saving. Your cloud copy is unchanged. Reloading..."',
  '"Cloud data not loaded - not saving. Your cloud copy is unchanged."');
rep('guard-merge-trip',
  'payload.settings=sm;changed=true;',
  'var __anLost=false;Object.keys(cs).forEach(function(k){if(!(k in ps))__anLost=true;});payload.settings=sm;if(__anLost)changed=true;');

/* ---- guards on the result ---- */
if(h.length<2800000)throw new Error('page shrank unexpectedly: '+h.length);
if(h.indexOf('Reloading...')>=0)throw new Error('reload text still present');
if(h.split('location.reload()').length-1!==reloadsBefore-1)throw new Error('reload count did not drop by exactly one');
if(h.indexOf('nav.fixed.bottom-0{background:var(--bg-app)!important')<0)throw new Error('bar rule missing');
if(h.indexOf('label:ql(Ia,"dashboard")')<0)throw new Error('nav labels not patched');
if(h.indexOf('Bulk supplier bill')>=0||h.indexOf('Bulk Stock In')>=0||h.indexOf('New Bulk Purchase')>=0||h.indexOf('Create Bulk Purchase')>=0||h.indexOf('Add Bulk Purchase')>=0)throw new Error('a bulk string survived');
if(h.indexOf('Bulk Add Products')<0)throw new Error('the bulk-add feature was touched by mistake');
if(h.indexOf('#an5-bar,#an5-res{display:none!important}')<0)throw new Error('search bar switch-off missing');
if(h.indexOf('onClick:()=>aa("search")')<0)throw new Error('search slot not rerouted');
if(h.indexOf('nav_sales:"Sales"')<0)throw new Error('english nav words not pinned');
if(h.indexOf('nav_sales:"Billing"')>=0)throw new Error('billing still in the english map');
fs.writeFileSync(out,h);
console.log('patched ->',out,h.length,'bytes');
console.log(JSON.stringify(counts));
