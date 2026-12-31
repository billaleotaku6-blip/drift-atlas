/* Pure comparison helpers. Kept separate so the same logic powers the app and browser tests. */
(function (root) {
  'use strict';
  function parseCSV(text) {
    const records=[]; let record=[], cell='', quoted=false, skipLF=false;
    text=String(text).replace(/^\uFEFF/,'');
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(skipLF){skipLF=false;if(ch==='\n')continue;}
      if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}
      else if(ch==='"'){if(cell.length)throw Error('Unexpected quote in an unquoted value.');quoted=true;}
      else if(ch===','){record.push(cell);cell='';}
      else if(ch==='\n'||ch==='\r'){record.push(cell);cell='';if(record.some(x=>x!==''))records.push(record);record=[];if(ch==='\r')skipLF=true;}
      else cell+=ch;
    }
    if(quoted)throw Error('A quoted value is not closed.');
    if(cell.length||record.length){record.push(cell);if(record.some(x=>x!==''))records.push(record);}
    if(records.length<2)throw Error('This CSV needs a header row and at least one data row.');
    const headers=records[0].map((h,i)=>h.trim()||`column_${i+1}`);
    if(new Set(headers).size!==headers.length)throw Error('Column names must be unique.');
    const rows=records.slice(1).map((cells,index)=>{
      if(cells.length>headers.length&&cells.slice(headers.length).some(x=>x!==''))throw Error(`Row ${index+2} has more values than the header.`);
      return Object.fromEntries(headers.map((h,j)=>[h,(cells[j]??'').trim()]));
    });
    return {headers,rows};
  }
  function findKey(a,b){const common=a.filter(h=>b.includes(h));return common.find(h=>/^(id|uuid|key|record_id|account_id|user_id)$/i.test(h))||common.find(h=>(/(^|_)id$/i).test(h))||null;}
  function compareSnapshots(before,after){
    const common=before.headers.filter(h=>after.headers.includes(h)),key=findKey(before.headers,after.headers);
    if(!common.length)throw Error('These files do not share any column names.');
    if(!key)throw Error('Could not identify a shared ID column. Use id, *_id, uuid, key, or record_id.');
    const oldMap=new Map(),newMap=new Map();
    for(const [label,rows,map] of [['Earlier',before.rows,oldMap],['Later',after.rows,newMap]])for(const row of rows){const id=row[key];if(id==null||id.trim()==='')throw Error(`${label} snapshot has a row without a value in “${key}”.`);if(map.has(id))throw Error(`${label} snapshot has duplicate key “${id}”.`);map.set(id,row);}
    const changes=[],added=[],removed=[],missing=[],numeric={};const changedFields=new Set();
    for(const [id,current] of newMap){const previous=oldMap.get(id);if(!previous){added.push({id,type:'added',diffs:[]});continue;}const diffs=[];
      for(const field of common){if(field===key)continue;const oldV=previous[field]??'',newV=current[field]??'';if(oldV!==newV){diffs.push({field,oldV,newV});changedFields.add(field);}if(oldV.trim()&&!newV.trim())missing.push({id,field});const n1=Number(oldV),n2=Number(newV);if(oldV.trim()&&newV.trim()&&Number.isFinite(n1)&&Number.isFinite(n2)&&n1!==n2)(numeric[field]??=[]).push({id,delta:n2-n1,oldV,newV});}
      if(diffs.length)changes.push({id,type:'changed',diffs});}
    for(const id of oldMap.keys())if(!newMap.has(id))removed.push({id,type:'removed',diffs:[]});
    changes.sort((a,b)=>b.diffs.length-a.diffs.length||a.id.localeCompare(b.id));
    const outliers=[];for(const [field,values]of Object.entries(numeric)){if(values.length<3)continue;const abs=values.map(v=>Math.abs(v.delta)).sort((a,b)=>a-b),median=abs[Math.floor(abs.length/2)];if(!median)continue;for(const v of values)if(Math.abs(v.delta)>=median*4&&Math.abs(v.delta)>=20)outliers.push({...v,field});}
    return {key,common,changes,added,removed,missing,outliers,changedFields:[...changedFields],addedFields:after.headers.filter(h=>!before.headers.includes(h)),removedFields:before.headers.filter(h=>!after.headers.includes(h)),totalBefore:oldMap.size,totalAfter:newMap.size};
  }
  root.DriftEngine={parseCSV,compareSnapshots,findKey};
})(globalThis);
