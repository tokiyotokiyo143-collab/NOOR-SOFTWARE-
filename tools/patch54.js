// v55 patch (on the v54 page): website orders on Home, with real actions.
//  - the Home card now appears on the real dashboard (it was keyed on a text
//    marker the dashboard no longer prints, so it never painted)
//  - each order can be Confirmed, Cancelled, or given a 2 / 3 day delivery promise
//  - those changes are written to the order document so the website can show them
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch54.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// 1) the dashboard test: the old marker is gone from the dashboard, so the card never showed
h = rep(h, String.raw`function onDash(){ return (document.body.innerText||'').indexOf('Quick Actions')>=0 }`,
String.raw`function onDash(){
  var t=document.body.innerText||'';
  return t.indexOf('Shop Day')>=0||t.indexOf('Quick Workspace')>=0||t.indexOf('Quick Actions')>=0;
}`, 1);

// 2) status label + the writer
h = rep(h, String.raw`async function markBilled(id){`,
String.raw`function statusLabel(o){
  var s=String((o&&o.status)||'new');
  if(s==='confirmed')return 'Confirmed';
  if(s==='cancelled')return 'Cancelled';
  if(s==='billed')return 'Billed';
  return 'New';
}
async function setOrderStatus(o,status,days,sheet){
  var t; try{ t=await tok() }catch(e){ t=null }
  if(!t){ if(window.__noorToast)window.__noorToast('Sign in to change this order.'); return }
  var now=new Date();
  var fields={status:{stringValue:status},statusUpdatedAt:{timestampValue:now.toISOString()}};
  if(days){
    fields.deliveryDays={integerValue:String(days)};
    fields.deliveryDate={stringValue:new Date(now.getTime()+days*86400000).toISOString().slice(0,10)};
  }
  var mask=Object.keys(fields).map(function(k){return 'updateMask.fieldPaths='+k}).join('&');
  try{
    var r=await fetch(BASE+'publicShops/'+shopKey+'/orders/'+o.id+'?'+mask,{
      method:'PATCH',
      headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},
      body:JSON.stringify({fields:fields})
    });
    if(!r.ok){ if(window.__noorToast)window.__noorToast('Could not save this order ('+r.status+').'); return }
  }catch(e){ if(window.__noorToast)window.__noorToast('Could not save this order.'); return }
  o.status=status;
  if(days){ o.deliveryDays=days; o.deliveryDate=fields.deliveryDate.stringValue }
  if(window.__noorToast) window.__noorToast(status==='cancelled'?'Order cancelled':(days?('Delivery promise: '+days+' days'):'Order confirmed'));
  if(sheet)sheet.remove();
  orders=orders.filter(function(x){return x.status!=='cancelled'&&x.status!=='billed'});
  paintCard();
}
async function markBilled(id){`, 1);

// 3) the actions in the order sheet
const BILL_BTN = String.raw`    '<button type="button" id="anOrderBill" class="accent-btn" style="width:100%;min-height:52px;border-radius:14px;border:0;margin-top:14px;font:900 15px/1 inherit">Bill it and send on WhatsApp</button>'+`;
const ACTIONS = String.raw`    '<div style="margin-top:14px;border-top:1px solid var(--border-subtle,#222);padding-top:12px">'+
      '<div style="font:800 11px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted,#8e929e)">Order status <span style="color:var(--accent,#FF1F8E)">'+statusLabel(o)+'</span></div>'+
      (o.deliveryDate?'<div style="margin-top:6px;font:700 12px/1.3 inherit;color:var(--text-secondary,#aaa)">Delivery by '+esc(o.deliveryDate)+'</div>':'')+
      '<div style="display:flex;gap:8px;margin-top:10px">'+
        '<button type="button" data-ost="confirmed" style="flex:1;min-height:48px;border-radius:14px;border:0;background:#16a34a;color:#fff;font:900 13px/1 inherit;cursor:pointer">Confirm order</button>'+
        '<button type="button" data-ost="cancelled" style="flex:1;min-height:48px;border-radius:14px;border:1px solid #ef4444;background:transparent;color:#ef4444;font:900 13px/1 inherit;cursor:pointer">Cancel order</button>'+
      '</div>'+
      '<div style="display:flex;gap:8px;margin-top:8px">'+
        '<button type="button" data-odays="2" style="flex:1;min-height:46px;border-radius:14px;border:1px solid var(--border-neon,rgba(255,31,142,.5));background:var(--accent-soft,rgba(255,31,142,.15));color:var(--accent,#FF1F8E);font:900 12px/1 inherit;cursor:pointer">Deliver in 2 days</button>'+
        '<button type="button" data-odays="3" style="flex:1;min-height:46px;border-radius:14px;border:1px solid var(--border-neon,rgba(255,31,142,.5));background:var(--accent-soft,rgba(255,31,142,.15));color:var(--accent,#FF1F8E);font:900 12px/1 inherit;cursor:pointer">Deliver in 3 days</button>'+
      '</div>'+
    '</div>'+
` + BILL_BTN;
h = rep(h, BILL_BTN, ACTIONS, 1);

// 4) wire them
h = rep(h, String.raw`  document.getElementById('anOrderBill').onclick=function(){ bill(o,host2) };`,
String.raw`  document.getElementById('anOrderBill').onclick=function(){ bill(o,host2) };
  host2.querySelectorAll('[data-ost]').forEach(function(b){
    b.onclick=function(){ setOrderStatus(o,b.getAttribute('data-ost'),0,host2) };
  });
  host2.querySelectorAll('[data-odays]').forEach(function(b){
    b.onclick=function(){ setOrderStatus(o,'confirmed',+b.getAttribute('data-odays'),host2) };
  });`, 1);

// 5) card: show the status of each row and count what still needs action
h = rep(h, String.raw`      '<div style="font:800 11px/1 inherit;color:var(--accent,#FF1F8E)">'+orders.length+' waiting</div></div>'+`,
String.raw`      '<div style="font:800 11px/1 inherit;color:var(--accent,#FF1F8E)">'+(function(){var n=0;orders.forEach(function(o){if(String(o.status||'new')==='new')n++});return n+(n===1?' new order':' new orders')})()+'</div></div>'+`, 1);

h = rep(h, String.raw`      '<span style="display:block;font:400 11px/1.3 inherit;color:var(--text-muted,#8e929e)">'+esc(o.phone||'')+' \u00B7 '+(o.lines||[]).length+' item'+((o.lines||[]).length===1?'':'s')+'</span></span>'+`,
String.raw`      '<span style="display:block;font:400 11px/1.3 inherit;color:var(--text-muted,#8e929e)">'+esc(o.phone||'')+' \u00B7 '+(o.lines||[]).length+' item'+((o.lines||[]).length===1?'':'s')+' \u00B7 '+statusLabel(o)+'</span></span>'+`, 1);

if(h.indexOf('setOrderStatus')<0) throw new Error('order actions missing');
if(h.indexOf('Deliver in 2 days')<0) throw new Error('delivery buttons missing');
fs.writeFileSync(out,h);
console.log('v55 patch applied: website orders card + confirm / cancel / delivery.');
