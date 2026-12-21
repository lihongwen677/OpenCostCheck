// Minimal OOXML interchange for a single worksheet. No macros or formula evaluation.
const enc=new TextEncoder(), dec=new TextDecoder();
function crc(data){
  let c=-1;
  for(const b of data){
    c^=b;
    for(let i=0;i<8;i++) c=(c>>>1)^((c&1)?0xedb88320:0);
  }
  return (c^-1)>>>0;
}
function zip(files){
  const word=n=>[n&255,(n>>>8)&255], long=n=>[...word(n),...word(n>>>16)];
  const out=[],central=[];
  let offset=0;
  for(const [name,xml] of Object.entries(files)){
    const path=enc.encode(name), data=enc.encode(xml);
    const info=[...word(20),0,0,0,0,0,0,33,0,...long(crc(data)),...long(data.length),...long(data.length),...word(path.length),0,0];
    const header=new Uint8Array([80,75,3,4,...info,...path]);
    out.push(header,data);
    central.push(new Uint8Array([80,75,1,2,20,0,...info,...Array(10).fill(0),...long(offset),...path]));
    offset+=header.length+data.length;
  }
  const count=word(central.length);
  return new Blob([...out,...central,new Uint8Array([80,75,5,6,0,0,0,0,...count,...count,
    ...long(central.reduce((n,v)=>n+v.length,0)),...long(offset),0,0])],
    {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function workbook(rows){
  const ns='http://schemas.openxmlformats.org/', sheet=ns+'spreadsheetml/2006/main';
  const rel=ns+'officeDocument/2006/relationships';
  const link=(type,target)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>';
  const xml=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const body=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
    const cell='<c r="'+String.fromCharCode(65+j)+(i+1)+'"';
    return typeof v==='number' && isFinite(v)?cell+'><v>'+v+'</v></c>':cell+' t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';
  }).join('')+'</row>').join('');
  const type='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return zip({
    '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+type+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+type+'worksheet+xml"/></Types>',
    '_rels/.rels':link('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml':'<workbook xmlns="'+sheet+'" xmlns:r="'+rel+'"><sheets><sheet name="OpenCostCheck" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+sheet+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="23" customWidth="1"/><col min="2" max="10" width="19" customWidth="1"/><col min="11" max="11" width="46" customWidth="1"/></cols><sheetData>'+body+'</sheetData><autoFilter ref="A1:'+String.fromCharCode(64+rows[0].length)+rows.length+'"/></worksheet>'
  });
}
async function archive(buffer){
  const data=new Uint8Array(buffer), view=new DataView(buffer);
  const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
  let end=data.length-22;
  while(end>=0 && u32(end)!==0x06054b50) end--;
  if(end<0 || u16(end+10)>2000) throw Error('zip');
  const files=new Map();
  for(let i=0,pos=u32(end+16);i<u16(end+10);i++){
    if(u32(pos)!==0x02014b50) throw Error('zip');
    const len=u16(pos+28), name=dec.decode(data.subarray(pos+46,pos+46+len));
    files.set(name,pos);
    pos+=46+len+u16(pos+30)+u16(pos+32);
  }
  let budget=16*1024*1024;
  return async name=>{
    const pos=files.get(name);
    if(pos===undefined) return '';
    const method=u16(pos+10), size=u32(pos+24), local=u32(pos+42);
    if(size>budget || ![0,8].includes(method) || u16(pos+8)&1) throw Error('zip');
    budget-=size;
    const start=local+30+u16(local+26)+u16(local+28);
    let raw=data.subarray(start,start+u32(pos+20));
    if(method===8){
      const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      const reader=stream.getReader(), result=new Uint8Array(size);
      let at=0;
      while(true){
        const {done,value}=await reader.read();
        if(done) break;
        if(at+value.length>size){await reader.cancel();throw Error('size')}
        result.set(value,at);at+=value.length;
      }
      if(at!==size) throw Error('size');
      raw=result;
    }
    if(raw.length!==size || crc(raw)!==u32(pos+16)) throw Error('crc');
    return dec.decode(raw);
  };
}
async function readBook(buffer){
  const read=await archive(buffer);
  const parse=async path=>{
    const source=await read(path);
    if(!source) return null;
    if(/<!DOCTYPE/i.test(source)) throw Error('xml');
    const doc=new DOMParser().parseFromString(source,'application/xml');
    if(doc.querySelector('parsererror')) throw Error('xml');
    return doc;
  };
  const all=(node,tag)=>node?Array.from(node.getElementsByTagNameNS('*',tag)):[];
  const rich=node=>all(node,'t').map(n=>n.textContent).join('');
  const sheet=all(await parse('xl/workbook.xml'),'sheet')[0];
  const id=Array.from(sheet.attributes).find(a=>a.localName==='id').value;
  const rel=all(await parse('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===id);
  const path=rel.getAttribute('Target').replace(/^\/xl\//,'').replace(/^\.\//,'');
  if(!/^worksheets\/[\w.-]+\.xml$/.test(path)) throw Error('sheet');
  const strings=all(await parse('xl/sharedStrings.xml'),'si').map(rich);
  const doc=await parse('xl/'+path), rows=[];
  let width=4;
  for(const row of all(doc,'row')){
    const n=Number(row.getAttribute('r')||rows.length+1);
    if(!Number.isInteger(n)||n<1||n>10001) throw Error('limit');
    const cells=[];
    for(const cell of all(row,'c')){
      const ref=cell.getAttribute('r')||'', t=cell.getAttribute('t');
      let v=all(cell,'v')[0]?.textContent;
      if(t==='inlineStr') v=rich(cell);
      if(t==='s') v=strings[Number(v)];
      if(all(cell,'f').length && !v) throw Error('formula');
      if(!v) continue;
      if(!/^[A-E]\d+$/.test(ref)) throw Error('columns');
      const j=ref.charCodeAt(0)-65;
      cells[j]=v.replace(/[\r\n\t]/g,' ');
      width=Math.max(width,j+1);
    }
    rows[n-1]=cells;
  }
  if(!rows.some(a=>a.length)) throw Error('empty');
  if(/^(单位|计量单位|unit)$/i.test(rows.find(a=>a?.length)?.[1])) width=5;
  return rows.map(a=>{a.length=width;return a.join('\t')}).join('\n');
}
if(typeof module!=='undefined') module.exports={archive,workbook};
