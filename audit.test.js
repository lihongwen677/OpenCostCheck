const test=require('node:test');
const assert=require('node:assert/strict');
const {audit}=require('./audit');
const {archive,workbook}=require('./workbook');
const rows=s=>audit(s).rows;
test('round half away from zero',()=>{
  assert.deepEqual(rows('A\t1\t1.005\t1.01\nB\t-1\t1.005\t-1.01').map(r=>r.expected),['1.01','-1.01']);
});
test('opposite differences remain visible',()=>{
  const a=audit('A\t2\t50\t110\nB\t2\t50\t90');
  assert.equal(a.net,'0.00');assert.equal(a.absolute,'20.00');
});
test('invalid lines stay visible and out of totals',()=>{
  const a=audit('A\t1\t\t3\nB\t1\t2,00\t2\nC\t1\t2\nD\t1\t1,000\t1002');
  assert.deepEqual(a.rows.map(r=>r.flags[0]),['number','number','shape','math']);
  assert.equal(a.net,'2.00');
});
test('duplicate points to original worksheet row',()=>{
  const r=rows('名称\t数量\t单价\t合价\n\nDoor\t1\t2.0\t2\ndoor\t1.0\t2\t2.00');
  assert.equal(r[1].first,3);
});
test('units cannot mix',()=>{
  const r=rows('A\tm\t1\t20\t20\nA\tm\t2\t20\t40\nA\tm²\t3\t88\t264');
  assert.ok(r.every(x=>!x.flags.length));
});
test('strict threshold and configurable rate',()=>{
  const s='A\t1\t10\t10\nA\t2\t10\t20\nA\t1\t12\t12';
  assert.deepEqual(rows(s)[2].flags,[]);
  assert.deepEqual(audit(s,10).rows[2].flags,['rate']);
});
test('median ignores nonpositive prices',()=>{
  const r=rows('A\t1\t10\t10\nA\t2\t10\t20\nA\t1\t30\t30\nA\t1\t0\t0');
  assert.deepEqual(r[2].flags,['rate']);assert.equal(r[3].median,undefined);
});
test('Excel text is escaped, never treated as formula',async()=>{
  const book=await archive(await workbook([['Item','Qty'],['=1+2<&',3]]).arrayBuffer());
  const body=await book('xl/worksheets/sheet1.xml');
  assert.match(body,/=1\+2&lt;&amp;/);assert.doesNotMatch(body,/<f>/);
  assert.match(body,/<v>3<\/v>/);
});
test('corrupt archives fail',async()=>assert.rejects(archive(new ArrayBuffer(10))));
