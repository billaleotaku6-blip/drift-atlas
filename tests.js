(() => {
  const tests=[];const test=(name,fn)=>tests.push({name,fn});const equal=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);};const throws=(fn,part)=>{try{fn();}catch(e){if(!String(e.message).includes(part))throw Error(`Expected error containing “${part}”, got “${e.message}”`);return;}throw Error('Expected the operation to throw.');};
  const parse=DriftEngine.parseCSV,compare=DriftEngine.compareSnapshots;
  test('parses commas and escaped quotes inside quoted cells',()=>{const x=parse('id,note\n1,"hello, ""world"""');equal(x.rows[0].note,'hello, "world"');});
  test('accepts a UTF-8 BOM and CRLF line endings',()=>{const x=parse('\uFEFFid,name\r\n1,Ada\r\n');equal(x.rows[0].name,'Ada');});
  test('rejects duplicate headers',()=>throws(()=>parse('id,id\n1,2'),'unique'));
  test('rejects an unterminated quoted value',()=>throws(()=>parse('id,note\n1,"unfinished'),'not closed'));
  test('matches by ID regardless of row order',()=>{const a=parse('id,v\n1,a\n2,b'),b=parse('id,v\n2,b\n1,a');equal(compare(a,b).changes.length,0);});
  test('finds field changes and values that became blank',()=>{const a=parse('id,v\n1,old'),b=parse('id,v\n1,');const r=compare(a,b);equal(r.changes[0].diffs[0].field,'v');equal(r.missing.length,1);});
  test('finds added and removed records',()=>{const r=compare(parse('id,v\n1,a\n2,b'),parse('id,v\n1,a\n3,c'));equal([r.added[0].id,r.removed[0].id],['3','2']);});
  test('reports added and removed columns',()=>{const r=compare(parse('id,old\n1,a'),parse('id,new\n1,b'));equal(r.addedFields,['new']);equal(r.removedFields,['old']);});
  test('flags a numeric movement that is far from peer changes',()=>{const a=parse('id,v\n1,10\n2,20\n3,30\n4,40'),b=parse('id,v\n1,11\n2,21\n3,31\n4,100');equal(compare(a,b).outliers.map(x=>x.id),['4']);});
  test('rejects duplicate record keys',()=>throws(()=>compare(parse('id,v\n1,a\n1,b'),parse('id,v\n1,a')),'duplicate key'));
  test('rejects files without a recognized shared key',()=>throws(()=>compare(parse('code,v\na,1'),parse('code,v\na,2')),'shared ID'));
  let passed=0,failed=0;const list=document.getElementById('testList');for(const item of tests){const li=document.createElement('li');try{item.fn();li.className='pass';li.textContent=`✓  ${item.name}`;passed++;}catch(e){li.className='fail';li.textContent=`✗  ${item.name} — ${e.message}`;failed++;}list.appendChild(li);}document.getElementById('summary').textContent=`${passed} passed · ${failed} failed · ${tests.length} total`;document.getElementById('summary').style.color=failed?'#ab4d42':'#4d7b46';
})();
