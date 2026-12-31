/* CSV ingestion and diff run off the UI thread. File streams are consumed in chunks. */
importScripts('engine.js');

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_ROWS = 250000;

async function readCSV(file, side) {
  if (file.size > MAX_FILE_BYTES) throw Error(`${file.name} is larger than the 100 MB safety limit.`);
  if (!file.stream) throw Error('This browser does not support streamed file reading. Please use a current version of Chrome, Edge, or Firefox.');
  const reader=file.stream().getReader(),decoder=new TextDecoder('utf-8');
  let records=[],record=[],cell='',quoted=false,skipLF=false,pendingQuote=false,consumed=0;
  function pushRecord(){record.push(cell);cell='';if(record.some(x=>x!==''))records.push(record);record=[];if(records.length>MAX_ROWS+1)throw Error(`More than ${MAX_ROWS.toLocaleString()} rows found. Split the file into smaller snapshots.`);}
  function consume(chunk){let start=0;if(pendingQuote&&chunk.length){pendingQuote=false;if(chunk[0]==='"'){cell+='"';start=1;}else quoted=false;}for(let i=start;i<chunk.length;i++){const ch=chunk[i];if(skipLF){skipLF=false;if(ch==='\n')continue;}if(quoted){if(ch==='"'){if(i+1===chunk.length){pendingQuote=true;break;}if(chunk[i+1]==='"'){cell+='"';i++;}else quoted=false;}else cell+=ch;}else if(ch==='"'){if(cell.length)throw Error('Unexpected quote in an unquoted value.');quoted=true;}else if(ch===','){record.push(cell);cell='';}else if(ch==='\n'||ch==='\r'){pushRecord();if(ch==='\r')skipLF=true;}else cell+=ch;}}
  while(true){const {value,done}=await reader.read();if(done)break;const text=decoder.decode(value,{stream:true});consume(text);consumed+=value.byteLength;self.postMessage({type:'progress',side,progress:file.size?Math.min(99,Math.round(consumed/file.size*100)):0});}
  const tail=decoder.decode();consume(tail);if(pendingQuote){pendingQuote=false;quoted=false;}if(quoted)throw Error('A quoted value is not closed.');if(cell.length||record.length){pushRecord();}
  if(records.length<2)throw Error(`${file.name} needs a header row and at least one data row.`);
  const headers=records[0].map((h,i)=>h.replace(/^\uFEFF/,'').trim()||`column_${i+1}`);if(new Set(headers).size!==headers.length)throw Error(`${file.name} has duplicate column names.`);
  const rows=records.slice(1).map((cells,index)=>{if(cells.length>headers.length&&cells.slice(headers.length).some(x=>x!==''))throw Error(`${file.name}, row ${index+2}, has more values than its header.`);return Object.fromEntries(headers.map((h,j)=>[h,(cells[j]??'').trim()]));});
  return {headers,rows};
}

self.onmessage=async event=>{
  const {beforeFile,afterFile}=event.data;
  try{
    const before=await readCSV(beforeFile,'before');
    const after=await readCSV(afterFile,'after');
    self.postMessage({type:'progress',side:'compare',progress:100});
    const result=DriftEngine.compareSnapshots(before,after);
    self.postMessage({type:'done',result,files:{before:beforeFile.name,after:afterFile.name,beforeBytes:beforeFile.size,afterBytes:afterFile.size}});
  }catch(error){self.postMessage({type:'error',message:error?.message||'Could not compare these snapshots.'});}
};
