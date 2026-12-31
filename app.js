(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const byId = (id) => document.getElementById(id);
  let older = null, newer = null, report = null;

  const sampleA = `id,owner,plan,monthly_usd,region,last_seen
acct-104,Mina Park,Starter,29,West,2025-02-02
acct-118,Jonas Reed,Team,89,Central,2025-02-03
acct-127,Amara Cole,Team,89,East,2025-02-03
acct-132,Leo Martin,Enterprise,420,West,2025-02-04
acct-145,Noor Ali,Starter,29,Central,2025-02-04
acct-151,Evan Brooks,Team,89,East,2025-02-05
acct-163,Iris Chen,Starter,29,West,2025-02-05
acct-177,Sam Rivera,Enterprise,420,Central,2025-02-06
acct-181,Maya Singh,Team,89,East,2025-02-06
acct-193,Theo James,Starter,29,West,2025-02-07
acct-204,Zara Wells,Team,89,Central,2025-02-07
acct-219,Alex Kim,Enterprise,420,East,2025-02-08
acct-227,Remy Fox,Starter,29,West,2025-02-08
acct-233,Elena Cruz,Team,89,Central,2025-02-09
acct-248,Harper Lane,Starter,29,East,2025-02-09
acct-256,Arlo Gray,Team,89,West,2025-02-10
acct-261,Nia Patel,Enterprise,420,Central,2025-02-10
acct-274,Ezra Bell,Starter,29,East,2025-02-11
acct-282,Quinn Moss,Team,89,West,2025-02-11
acct-295,June Park,Starter,29,Central,2025-02-12`;
  const sampleB = `id,owner,plan,monthly_usd,region,last_seen
acct-104,Mina Park,Starter,29,West,2025-02-02
acct-118,Jonas Reed,Team,89,Central,2025-02-03
acct-127,Amara Cole,Team,99,East,2025-02-03
acct-132,Leo Martin,Enterprise,420,West,2025-02-04
acct-145,Noor Ali,Starter,,Central,2025-02-04
acct-151,Evan Brooks,Enterprise,420,East,2025-02-05
acct-163,Iris Chen,Starter,29,West,2025-02-05
acct-177,Sam Rivera,Enterprise,420,Central,2025-02-06
acct-181,Maya Singh,Team,89,East,2025-02-06
acct-193,Theo James,Starter,29,West,2025-02-07
acct-204,Zara Wells,Team,89,Central,2025-02-07
acct-219,Alex Kim,Enterprise,420,East,2025-02-08
acct-227,Remy Fox,Starter,29,West,2025-02-08
acct-233,Elena Cruz,Team,89,North,2025-02-09
acct-248,Harper Lane,Starter,29,East,2025-02-09
acct-256,Arlo Gray,Team,89,West,2025-02-10
acct-261,Nia Patel,Enterprise,420,Central,2025-02-10
acct-274,Ezra Bell,Starter,29,East,2025-02-11
acct-295,June Park,Starter,29,Central,2025-02-12
acct-301,Robin Vale,Team,89,South,2025-02-13
acct-309,Kai Morgan,Starter,29,West,2025-02-13`;

  function parseCSV(text) {
    const rows = []; let row = [], cell = '', quoted = false;
    text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; }
      else if (ch === '"') quoted = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); if (row.some(v => v !== '')) rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell.length || row.length) { row.push(cell.replace(/\r$/, '')); if (row.some(v => v !== '')) rows.push(row); }
    if (rows.length < 2) throw new Error('This CSV needs a header row and at least one data row.');
    const headers = rows[0].map((h, i) => h.trim() || `column_${i + 1}`);
    if (new Set(headers).size !== headers.length) throw new Error('Column names must be unique. Please rename duplicate headers.');
    return { headers, rows: rows.slice(1).map((cells, i) => Object.fromEntries(headers.map((h, j) => [h, (cells[j] ?? '').trim()]))) };
  }
  function setFile(side, name, data) {
    if (side === 'before') { older = data; byId('beforeName').textContent = name; byId('beforeHint').textContent = `${data.rows.length} rows · ${data.headers.length} columns`; byId('beforeState').textContent = 'READY'; }
    else { newer = data; byId('afterName').textContent = name; byId('afterHint').textContent = `${data.rows.length} rows · ${data.headers.length} columns`; byId('afterState').textContent = 'READY'; }
    const zone = byId(`${side}File`).closest('.upload-zone'); zone.classList.add('loaded');
    byId('compareBtn').disabled = !(older && newer); byId('errorMessage').style.display = 'none';
  }
  async function loadFile(input, side) {
    const file = input.files[0]; if (!file) return;
    try { setFile(side, file.name, parseCSV(await file.text())); }
    catch (e) { showError(`${file.name}: ${e.message}`); input.value = ''; }
  }
  function showError(msg) { const el = byId('errorMessage'); el.textContent = msg; el.style.display = 'block'; }
  function chooseKey(a, b) { const shared = a.filter(h => b.includes(h)); return shared.find(h => /^(id|uuid|key|record_id|account_id|user_id)$/i.test(h)) || shared.find(h => /(^|_)id$/i.test(h)) || null; }
  const blank = (v) => v == null || String(v).trim() === '';
  function compare() {
    if (!older || !newer) return;
    const common = older.headers.filter(h => newer.headers.includes(h));
    if (!common.length) return showError('These files do not share any column names. Add a shared ID column to both snapshots.');
    const key = chooseKey(older.headers, newer.headers);
    if (!key) return showError('I couldn’t identify a shared ID column. Use a matching column named id, *_id, uuid, key, or record_id.');
    const aMap = new Map(), bMap = new Map();
    for (const [label, rows, map] of [['Earlier', older.rows, aMap], ['Later', newer.rows, bMap]]) {
      for (const row of rows) { const id = row[key]; if (blank(id)) return showError(`${label} snapshot has a row without a value in “${key}”. Every row needs a unique key.`); if (map.has(id)) return showError(`${label} snapshot has duplicate key “${id}” in “${key}”. Keys must be unique.`); map.set(id, row); }
    }
    const commonFields = common.filter(h => h !== key), changes = [], added = [], removed = [], missing = [], changedFields = new Set(), numericDeltas = {};
    for (const [id, current] of bMap) {
      const previous = aMap.get(id);
      if (!previous) { added.push({ id, type: 'added', diffs: [] }); continue; }
      const diffs = [];
      for (const field of commonFields) {
        const oldV = previous[field] ?? '', newV = current[field] ?? '';
        if (oldV !== newV) { diffs.push({ field, oldV, newV }); changedFields.add(field); }
        if (!blank(oldV) && blank(newV)) missing.push({ id, field });
        const n1 = Number(oldV), n2 = Number(newV);
        if (!blank(oldV) && !blank(newV) && Number.isFinite(n1) && Number.isFinite(n2) && n1 !== n2) {
          (numericDeltas[field] ||= []).push({ id, delta: n2 - n1, oldV, newV });
        }
      }
      if (diffs.length) changes.push({ id, type: 'changed', diffs });
    }
    for (const [id] of aMap) if (!bMap.has(id)) removed.push({ id, type: 'removed', diffs: [] });
    changes.sort((a, b) => b.diffs.length - a.diffs.length || a.id.localeCompare(b.id));
    const outliers = [];
    for (const [field, values] of Object.entries(numericDeltas)) {
      if (values.length < 3) continue;
      const abs = values.map(x => Math.abs(x.delta)).sort((a, b) => a - b), median = abs[Math.floor(abs.length / 2)];
      if (!median) continue;
      for (const v of values) if (Math.abs(v.delta) >= median * 4 && Math.abs(v.delta) >= 20) outliers.push({ ...v, field });
    }
    report = { key, common, changes, added, removed, missing, outliers, totalBefore: aMap.size, totalAfter: bMap.size, addedFields: newer.headers.filter(h => !older.headers.includes(h)), removedFields: older.headers.filter(h => !newer.headers.includes(h)), changedFields: [...changedFields], generated: new Date() };
    render();
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function short(s, n=28) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function render() {
    const r = report; byId('results').hidden = false;
    byId('reportDate').textContent = `· ${r.generated.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}`;
    const cards = [['RECORDS REVIEWED', r.totalBefore, 'in earlier snapshot', ''], ['FIELD CHANGES', r.changes.length, `${r.changedFields.length} columns shifted`, 'changed'], ['NEW RECORDS', r.added.length, 'not in earlier snapshot', 'added'], ['REMOVED', r.removed.length, 'missing from later snapshot', 'removed']];
    byId('statsGrid').innerHTML = cards.map(([label,value,cap,cls]) => `<article class="stat-card ${cls}"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-caption">${cap}</div></article>`).join('');
    const allCount = r.totalBefore + r.added.length, marks = Math.min(allCount, 200), changedIds = new Set(r.changes.map(x=>x.id)), addedIds = new Set(r.added.map(x=>x.id)), removedIds = new Set(r.removed.map(x=>x.id));
    const kinds = [...changedIds].map(()=> 'changed').concat([...addedIds].map(()=> 'added'), [...removedIds].map(()=> 'removed'));
    while(kinds.length < marks) kinds.push('');
    const dots = kinds.slice(0,marks).map(k=>`<i class="chart-dot ${k}" title="${k || 'unchanged'}"></i>`).join('');
    byId('chartWrap').innerHTML = `<div class="dot-chart" aria-label="${changedIds.size} changed, ${addedIds.size} added, ${removedIds.size} removed records">${dots}</div>`;
    byId('chartFootRight').textContent = `${r.totalAfter} records in later snapshot`;
    const signals = [];
    if (r.missing.length) signals.push(['warn','!','Values went quiet',`${r.missing.length} field${r.missing.length===1?'':'s'} became blank across ${new Set(r.missing.map(x=>x.id)).size} record${new Set(r.missing.map(x=>x.id)).size===1?'':'s'}.`]);
    if (r.outliers.length) signals.push(['warn','↗','Unusually large movement',`${r.outliers.slice(0,2).map(x=>`${esc(x.field)} on ${esc(x.id)}`).join(', ')} ${r.outliers.length===1?'shifted':'shifted'} further than other numeric changes.`]);
    if (r.addedFields.length) signals.push(['info','+','New columns appeared',`${r.addedFields.map(esc).join(', ')} ${r.addedFields.length===1?'was':'were'} not in the earlier export.`]);
    if (r.removedFields.length) signals.push(['warn','−','Columns went missing',`${r.removedFields.map(esc).join(', ')} ${r.removedFields.length===1?'was':'were'} not in the later export.`]);
    if (r.removed.length) signals.push(['info','−','Records left the map',`${r.removed.length} record${r.removed.length===1?'':'s'} no longer appear in the later snapshot.`]);
    if (!signals.length) signals.push(['good','✓','Snapshots look steady','No missing values, schema shifts, or unusually large numeric movements detected.']);
    byId('signals').innerHTML = signals.slice(0,5).map(([kind,icon,title,desc])=>`<div class="signal-item"><span class="signal-icon ${kind}">${icon}</span><div><strong>${title}</strong><p>${desc}</p></div></div>`).join('');
    byId('signalCount').textContent = `${signals.length} signal${signals.length===1?'':'s'}`; byId('reportRows').textContent = `${r.totalBefore} → ${r.totalAfter} records`;
    byId('searchInput').value = ''; byId('filterSelect').value = 'all'; renderLedger();
    byId('results').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function renderLedger() {
    const q = byId('searchInput').value.toLowerCase(), filter = byId('filterSelect').value;
    const entries = [...report.changes.flatMap(item => item.diffs.map(diff => ({id:item.id,type:item.type,diff}))), ...report.added.map(item=>({id:item.id,type:item.type})), ...report.removed.map(item=>({id:item.id,type:item.type}))].filter(item => (filter === 'all' || filter === item.type) && (item.id.toLowerCase().includes(q) || (item.diff && `${item.diff.field} ${item.diff.oldV} ${item.diff.newV}`.toLowerCase().includes(q))));
    byId('ledgerCount').textContent = entries.length;
    byId('ledgerBody').innerHTML = entries.slice(0,100).map(item => {
      let field, oldV, newV;
      if (item.diff) { field = item.diff.field; oldV = item.diff.oldV; newV = item.diff.newV; }
      else { field = item.type === 'added' ? 'New record' : 'Record removed'; oldV = item.type === 'removed' ? 'Present' : ''; newV = item.type === 'added' ? 'Present' : ''; }
      return `<tr><td>${esc(item.id)}</td><td><span class="change-pill ${item.type}">${item.type}</span></td><td>${esc(field)}</td><td>${oldV === '' ? '<span class="empty-value">—</span>' : `<span class="value-old">${esc(short(oldV))}</span>`}</td><td>${newV === '' ? '<span class="empty-value">—</span>' : `<span class="value-new">${esc(short(newV))}</span>`}</td></tr>`;
    }).join('') || `<tr><td colspan="5" style="text-align:center;padding:25px;color:#99a198">No matching changes in this view.</td></tr>`;
    byId('tableFoot').textContent = entries.length > 100 ? `Showing first 100 of ${entries.length} changes.` : `${entries.length} ${entries.length === 1 ? 'change' : 'changes'} shown · Click a filter or search to narrow the ledger.`;
  }
  function exportReport() {
    if (!report) return;
    const rows = [['record_id','change_type','field','previous_value','current_value']];
    for (const item of [...report.changes,...report.added,...report.removed]) {
      if (item.diffs.length) for (const d of item.diffs) rows.push([item.id,item.type,d.field,d.oldV,d.newV]);
      else rows.push([item.id,item.type,'','','']);
    }
    const csv = rows.map(row=>row.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv],{type:'text/csv;charset=utf-8'}), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href=url; a.download='drift-atlas-report.csv'; a.click(); URL.revokeObjectURL(url);
  }
  byId('beforeFile').addEventListener('change',e=>loadFile(e.currentTarget,'before'));
  byId('afterFile').addEventListener('change',e=>loadFile(e.currentTarget,'after'));
  document.querySelectorAll('.upload-zone').forEach(zone=>{zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('drag')});zone.addEventListener('dragleave',()=>zone.classList.remove('drag'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('drag');const f=e.dataTransfer.files[0];if(!f)return;const input=zone.querySelector('input');const dt=new DataTransfer();dt.items.add(f);input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))})});
  byId('sampleBtn').addEventListener('click',()=>{setFile('before','accounts_feb_01.csv',parseCSV(sampleA));setFile('after','accounts_feb_14.csv',parseCSV(sampleB));});
  byId('compareBtn').addEventListener('click',compare); byId('exportBtn').addEventListener('click',exportReport);
  byId('searchInput').addEventListener('input',renderLedger); byId('filterSelect').addEventListener('change',renderLedger);
  byId('helpBtn').addEventListener('click',()=>byId('aboutDialog').showModal()); byId('closeDialog').addEventListener('click',()=>byId('aboutDialog').close());
  byId('historyNav').addEventListener('click',()=>{if(report)byId('results').scrollIntoView({behavior:'smooth'});else showError('Run a comparison first and your report will appear here.');});
})();
