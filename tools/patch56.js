// v57 patch (on the v56 page):
//  1. the Website Orders card is always on Home, even with no orders ("0 new orders")
//  2. a "Send WhatsApp" action on a confirmed order - wa.me link with a ready
//     Tamil message carrying the order code, the items and the delivery date
//  3. Game History gets a Winners filter so won plays are easy to pick out
const fs=require('fs');
const [, , inp, out] = process.argv;
if(!inp||!out){console.error('usage: node tools/patch56.js <in.html> <out.html>');process.exit(1);}
let h=fs.readFileSync(inp,'utf8');
function rep(h, from, to, n){
  const c=h.split(from).length-1;
  if(c!==n) throw new Error('anchor count '+c+' expected '+n+' for: '+from.slice(0,60));
  return h.split(from).join(to);
}

// 1a) never hide the card at zero
h = rep(h, String.raw`  if(!orders.length){ if(host.parentNode)host.parentNode.removeChild(host); return }`,
           String.raw``, 1);

// 1b) fixed title
h = rep(h, String.raw`'<div style="font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa)">Website Order'+(orders.length>1?'s':'')+'</div>'+`,
           String.raw`'<div style="font:900 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary,#aaa)">Website Orders</div>'+`, 1);

// 1c) empty state inside the card
h = rep(h, String.raw`'<div style="margin-top:6px">'+rows+'</div></div>';`,
           String.raw`'<div style="margin-top:6px">'+(rows||'<div style="font:600 12px/1.5 inherit;color:var(--text-muted,#8e929e);padding:6px 0">No website orders yet. New orders from your site will show here.</div>')+'</div></div>';`, 1);

// 2a) the WhatsApp link + message
h = rep(h, String.raw`function openOrder(id){`,
String.raw`function orderCode(o){
  var c=(o&&o.code)||'';
  if(c)return String(c).toUpperCase();
  return String((o&&o.id)||'').replace(/[^a-zA-Z0-9]/g,'').slice(-8).toUpperCase();
}
function waText(o){
  var lines=(o.lines||[]).map(function(l){
    return '\u2022 '+([l.model,l.color].filter(Boolean).join(' ')||'Item')+' \u00D7 '+l.qty;
  }).join('\n');
  var d=o.deliveryDate?'\n\u0b9f\u0bc6\u0bb2\u0bbf\u0bb5\u0bb0\u0bbf: '+o.deliveryDate+(o.deliveryDays?' ('+o.deliveryDays+' \u0ba8\u0bbe\u0b9f\u0bcd\u0b95\u0bb3\u0bcd)':''):'';
  return '\u0bb5\u0ba3\u0b95\u0bcd\u0b95\u0bae\u0bcd '+((o.name||'')?o.name:'')+' \u{1F64F}\n'+
    '\u0b89\u0b99\u0bcd\u0b95\u0bb3\u0bcd \u0b86\u0bb0\u0bcd\u0b9f\u0bb0\u0bcd #'+orderCode(o)+' \u0b95\u0ba9\u0bcd\u0b83\u0baa\u0bb0\u0bcd\u0bae\u0bcd \u0b86\u0b95\u0bbf\u0bb5\u0bbf\u0b9f\u0bcd\u0b9f\u0ba4\u0bc1.\n'+
    lines+'\n'+
    '\u0bae\u0bca\u0ba4\u0bcd\u0ba4\u0bae\u0bcd: \u20B9'+(Math.round(+o.total||0).toLocaleString('en-IN'))+d+'\n'+
    '\u2014 An Noor Mobiles';
}
function waLink(o){
  var ph=String(o.phone||'').replace(/\D/g,'');
  if(ph.length===10)ph='91'+ph;
  return 'https://wa.me/'+ph+'?text='+encodeURIComponent(waText(o));
}
function openOrder(id){`, 1);

// 2b) the button in the sheet
h = rep(h, String.raw`    '<button type="button" id="anOrderBill" class="accent-btn" style="width:100%;min-height:52px;border-radius:14px;border:0;margin-top:14px;font:900 15px/1 inherit">Bill it and send on WhatsApp</button>'+`,
String.raw`    (String(o.status||'new')==='confirmed'?'<button type="button" id="anOrderWa" style="width:100%;min-height:52px;border-radius:14px;border:0;margin-top:12px;background:#25D366;color:#062e17;font:900 15px/1 inherit;cursor:pointer">Send WhatsApp to customer</button>'+'<div style="font:600 11px/1.4 inherit;color:var(--text-muted,#8e929e);margin-top:6px;text-align:center">Order code #'+esc(orderCode(o))+' \u00B7 opens WhatsApp with the message ready</div>':'')+
    '<button type="button" id="anOrderBill" class="accent-btn" style="width:100%;min-height:52px;border-radius:14px;border:0;margin-top:14px;font:900 15px/1 inherit">Bill it and send on WhatsApp</button>'+`, 1);

// 2c) wire it
h = rep(h, String.raw`  document.getElementById('anOrderBill').onclick=function(){ bill(o,host2) };`,
String.raw`  var waBtn=document.getElementById('anOrderWa');
  if(waBtn)waBtn.onclick=function(){ window.open(waLink(o),'_blank') };
  document.getElementById('anOrderBill').onclick=function(){ bill(o,host2) };`, 1);

// 2d) after Confirm / delivery, reopen the sheet so the WhatsApp button is right there
h = rep(h, String.raw`  if(sheet)sheet.remove();
  orders=orders.filter(function(x){return x.status!=='cancelled'&&x.status!=='billed'});
  paintCard();`,
String.raw`  if(sheet)sheet.remove();
  orders=orders.filter(function(x){return x.status!=='cancelled'&&x.status!=='billed'});
  paintCard();
  if(status!=='cancelled'&&o.status==='confirmed')openOrder(o.id);`, 1);

// 3) Game History: Winners filter
h = rep(h, String.raw`var host=null, rows=[], st='loading', errText='';`,
           String.raw`var host=null, rows=[], st='loading', errText='', wonOnly=false;`, 1);

h = rep(h, String.raw`  else body=rows.map(rowHtml).join('');`,
String.raw`  else {
    var shown=wonOnly?rows.filter(function(p){return p.won}):rows;
    body=shown.length?shown.map(rowHtml).join(''):'<div style="border:1px dashed var(--border-subtle,#2a2a33);border-radius:16px;padding:22px 16px;margin-top:12px;text-align:center;font:600 12px/1.5 inherit;color:var(--text-muted,#8b8b99)">No winners yet.</div>';
  }`, 1);

h = rep(h, String.raw`  var ref=el('button','min-height:40px;padding:0 12px;border-radius:12px;border:1px solid var(--border-neon,rgba(255,31,142,.5));background:var(--accent-soft,rgba(255,31,142,.15));color:var(--accent,#FF1F8E);font:800 12px/1 inherit;cursor:pointer','Refresh');
  ref.type='button';ref.onclick=function(){load()};
  head.appendChild(back);head.appendChild(title);head.appendChild(ref);`,
String.raw`  var ref=el('button','min-height:40px;padding:0 12px;border-radius:12px;border:1px solid var(--border-neon,rgba(255,31,142,.5));background:var(--accent-soft,rgba(255,31,142,.15));color:var(--accent,#FF1F8E);font:800 12px/1 inherit;cursor:pointer','Refresh');
  ref.type='button';ref.onclick=function(){load()};
  var wbtn=el('button','min-height:40px;padding:0 12px;border-radius:12px;font:800 12px/1 inherit;cursor:pointer;border:1px solid '+(wonOnly?'#22c55e':'var(--border-subtle,#2a2a33)')+';background:'+(wonOnly?'#22c55e':'transparent')+';color:'+(wonOnly?'#06240f':'var(--text-secondary,#b9b9c6)'),wonOnly?'Winners':'All plays');
  wbtn.type='button';wbtn.onclick=function(){ wonOnly=!wonOnly; paint() };
  head.appendChild(back);head.appendChild(title);head.appendChild(wbtn);head.appendChild(ref);`, 1);

if(h.indexOf('waLink')<0) throw new Error('whatsapp link missing');
if(h.indexOf('wonOnly')<0) throw new Error('winners filter missing');
if(h.indexOf('No website orders yet')<0) throw new Error('empty state missing');
fs.writeFileSync(out,h);
console.log('v57 patch applied: always-on orders card, WhatsApp send, winners filter.');
