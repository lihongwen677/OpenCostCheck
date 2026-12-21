function decimal(value) {
  const s = value.trim();
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s) || s.length > 40)
    throw Error('数字格式错误');
  const [whole, fraction = ''] = s.replaceAll(',', '').split('.');
  return [BigInt(whole + fraction), 10n ** BigInt(fraction.length)];
}
function cents(n, d) {
  return (n * 100n + (n < 0n ? -1n : 1n) * (d / 2n)) / d;
}
function money(n) {
  const a = n < 0n ? -n : n;
  return (n < 0n ? '-' : '') + a / 100n + '.' + String(a % 100n).padStart(2,'0');
}
// Signed fixed-point amounts. Keep the entered price precision for multiplication.
function audit(text, threshold=20) {
  const groups=new Map(), seen=new Map(), rows=[];
  let net=0n, absolute=0n;
  for (const [i,line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    if (rows.length>=10000) throw Error('limit');
    const cells=line.split('\t').map(x=>x.trim());
    if (!rows.length && /^(项目名称|名称|item|name)$/i.test(cells[0]) &&
        /^(数量|工程量|qty|quantity)$/i.test(cells.at(-3))) continue;
    const [name,unit,q,p,a]=cells.length===4?[cells[0],'',...cells.slice(1)]:cells;
    const r={line:i+1,name,unit,q,p,a,flags:[]};
    rows.push(r);
    if (!name || ![4,5].includes(cells.length)) {r.flags.push('shape');continue}
    let values;
    try {values=[q,p,a].map(decimal)}
    catch {r.flags.push('number');continue}
    const [[x,u],[y,v],[z,w]]=values;
    const expected=cents(x*y,u*v), entered=cents(z,w);
    const diff=entered-expected;
    net+=diff; absolute+=diff<0n?-diff:diff;
    Object.assign(r,{expected:money(expected),diff:money(diff),price:Number(y)/Number(v)});
    if(diff) r.flags.push('math');
    const key=[name,unit].map(s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' '));
    const id=JSON.stringify([...key,...[q,p,a].map(s=>s.replaceAll(',','').replace(/^\+/,'').replace(/^(-?)0+(?=\d)/,'$1').replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,''))]);
    if(seen.has(id)){r.flags.push('dup');r.first=seen.get(id)}
    else seen.set(id,r.line);
    const group=JSON.stringify(key);
    if(y>0n){
      if(!groups.has(group)) groups.set(group,[]);
      groups.get(group).push(r);
    }
  }
  for(const items of groups.values()){
    if(items.length<3) continue;
    const prices=items.map(r=>r.price).sort((a,b)=>a-b);
    const mid=Math.floor(prices.length/2);
    const median=(prices[mid]+prices[prices.length-1-mid])/2;
    for(const r of items){
      r.median=Number(median.toPrecision(12));
      if(Math.abs(r.price/median-1)>threshold/100+1e-12) r.flags.push('rate');
    }
  }
  return {rows,net:money(net),absolute:money(absolute)};
}
if(typeof module!=='undefined') module.exports={audit};
