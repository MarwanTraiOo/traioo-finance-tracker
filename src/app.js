import { CURRENCIES,CATEGORIES,createLedger,localDate,monthOffset,amountToMinor,minorToAmount,money,summarize,budgetStatus,selectTransactions,toCSV,validateLedger,validateTransaction,demoLedger } from './finance.js';

const KEY='traioo.finance.v1', THEME='traioo.theme';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let ledger=createLedger(), storageBlocked=false, startupError='';
try {const saved=localStorage.getItem(KEY); if(saved) ledger=validateLedger(JSON.parse(saved));}
catch {storageBlocked=true;startupError='Saved records could not be read. Your original storage has not been overwritten. Export any new session records before closing.';}
let view='overview', month=localDate().slice(0,7), filterType='all', query='', allMonths=false, editing=null;
const content=$('#content'), txDialog=$('#transaction-dialog'), budgetDialog=$('#budget-dialog'), txForm=$('#transaction-form'), budgetForm=$('#budget-form');
const format=n=>money(n,ledger.currency);
const monthName=m=>new Date(m+'-01T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'});
const dateName=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
function notify(message){$('#notice').textContent=message;$('#notice').hidden=!message;}
function commit(next, message='Saved.') {
  ledger=validateLedger(next);
  if(storageBlocked){notify('Session only: '+message+' Export a JSON backup before leaving.');return;}
  try {localStorage.setItem(KEY,JSON.stringify(ledger));notify(message);}
  catch {storageBlocked=true;notify('Browser storage is unavailable. Changes are in memory only; export a JSON backup now.');}
}
function go(v){
  if(!['overview','transactions','budgets','settings'].includes(v))v='overview';
  view=v; if(location.hash!=='#'+v)location.hash=v; render();
}
function empty(title,description){return '<div class="empty"><strong>'+esc(title)+'</strong>'+esc(description)+'</div>';}
function toolbar(){return '<div class="toolbar"><div class="month-controls"><button class="icon-btn" data-action="prev" aria-label="Previous month">‹</button><div class="month-label">'+monthName(month)+'</div><button class="icon-btn" data-action="next" aria-label="Next month">›</button><button class="text-btn" data-action="current">Today</button></div><span class="period">'+esc(ledger.currency)+' · Monthly view</span></div>';}
function txRows(records,edit=true){
  if(!records.length)return empty('No transactions','Add a transaction to start tracking your activity.');
  return '<div class="transaction-list">'+records.map(t=>'<div class="transaction"><div class="tx-info"><span class="tx-icon '+t.type+'" aria-hidden="true">'+(t.type==='income'?'↙':'↗')+'</span><div><div class="tx-title">'+esc(t.description)+'</div><div class="tx-meta">'+esc(t.category)+' · '+esc(t.type)+'</div></div></div><div class="tx-date">'+dateName(t.date)+'</div><div class="tx-amount '+(t.type==='income'?'positive':'')+'">'+(t.type==='income'?'+':'−')+esc(format(t.amount))+'</div>'+(edit?'<div class="tx-actions"><button class="text-btn" data-action="edit" data-id="'+esc(t.id)+'" aria-label="Edit '+esc(t.description)+'">Edit</button><button class="text-btn danger" data-action="delete" data-id="'+esc(t.id)+'" aria-label="Delete '+esc(t.description)+'">Delete</button></div>':'')+'</div>').join('')+'</div>';
}
function activityChart(){
  const series=Array.from({length:6},(_,i)=>{const m=monthOffset(month,i-5);return {month:m,...summarize(ledger.transactions,m)};});
  const max=Math.max(1,...series.flatMap(s=>[s.income,s.expense]));
  return '<div class="chart" aria-label="Monthly income and expenses">'+series.map(s=>'<div class="chart-month"><div class="bars"><div class="bar" style="--h:'+(s.income/max*100)+'%" role="img" title="'+esc(monthName(s.month)+': income '+format(s.income))+'" aria-label="'+esc(monthName(s.month)+': income '+format(s.income))+'"></div><div class="bar out" style="--h:'+(s.expense/max*100)+'%" role="img" title="'+esc(monthName(s.month)+': expenses '+format(s.expense))+'" aria-label="'+esc(monthName(s.month)+': expenses '+format(s.expense))+'"></div></div><small>'+new Date(s.month+'-01T12:00:00').toLocaleDateString('en-US',{month:'short'})+'</small></div>').join('')+'</div>';
}
function categories(s){
  const entries=Object.entries(s.byCategory).sort((a,b)=>b[1]-a[1]).slice(0,5);
  if(!entries.length)return empty('No spending yet','Your top expense categories will appear here.');
  return '<div class="category-list">'+entries.map(([category,amount])=>'<div><div class="category-top"><span>'+esc(category)+'</span><b>'+esc(format(amount))+'</b></div><div class="progress" role="img" aria-label="'+Math.round(amount/s.expense*100)+'% of spending"><i style="width:'+(amount/s.expense*100)+'%"></i></div></div>').join('')+'</div>';
}
function overview(){
  const s=summarize(ledger.transactions,month);
  const isEmpty=!ledger.transactions.length&&!Object.keys(ledger.budgets).length;
  const demo=ledger.transactions.some(t=>t.id.startsWith('demo-'));
  return toolbar()+(isEmpty?'<div class="panel demo-note"><p><strong>Make it yours.</strong><br>Start with your own records or explore with fictional sample data.</p><button class="secondary" data-action="demo">Load demo</button></div>':demo?'<div class="panel demo-note"><p><strong>Sample records are included.</strong><br>These are fictional amounts, not your actual finances.</p><button class="secondary" data-action="settings">Manage data</button></div>':'')+
  '<div class="balance-grid"><section class="panel metric hero"><span>Net cash flow</span><div class="number">'+esc(format(s.net))+'</div><small>Income minus expenses · selected month</small></section><section class="panel metric"><span>Income</span><div class="number positive">'+esc(format(s.income))+'</div><small>Money received</small></section><section class="panel metric"><span>Expenses</span><div class="number negative">'+esc(format(s.expense))+'</div><small>Money spent</small></section></div>'+
  '<div class="chart-grid"><section class="panel"><div class="section-heading"><div><h2>Cash flow</h2><small>Last six months</small></div><div class="legend"><span><i></i>Income</span><span><i class="expense"></i>Expenses</span></div></div>'+activityChart()+'</section><section class="panel"><div class="section-heading"><div><h2>Top spending</h2><small>By category</small></div></div>'+categories(s)+'</section></div>'+
  '<section class="panel"><div class="section-heading"><h2>Recent activity</h2><button class="text-btn" data-action="transactions">View all</button></div>'+txRows(selectTransactions(ledger.transactions,{month}).slice(0,5),false)+'</section>';
}
function renderTransactionRows(){
  const records=selectTransactions(ledger.transactions,{month:allMonths?'':month,type:filterType,search:query});
  $('#tx-count').textContent=records.length+' transaction'+(records.length===1?'':'s');
  $('#tx-results').innerHTML=txRows(records);
}
function transactions(){
  return toolbar()+'<section class="panel"><div class="section-heading"><div><h2>Activity</h2><small id="tx-count"></small></div><button class="secondary" data-action="export-csv">Export CSV</button></div><div class="filters"><input id="search" type="search" value="'+esc(query)+'" placeholder="Search transactions" aria-label="Search transactions"><select id="filter-type" aria-label="Filter by type"><option value="all">All types</option><option value="income">Income</option><option value="expense">Expenses</option></select><select id="filter-period" aria-label="Filter by period"><option value="month">Selected month</option><option value="all">All dates</option></select></div><div id="tx-results"></div></section>';
}
function budgets(){
  const list=budgetStatus(ledger,month);
  return toolbar()+'<div class="section-heading"><div><h2>Monthly budgets</h2><small>Track spending against your category limits.</small></div><button class="primary" data-action="add-budget">＋ Set budget</button></div>'+
  (list.length?'<div class="budget-grid">'+list.map(b=>'<section class="panel budget-card"><h3>'+esc(b.category)+'</h3><div class="amount">'+esc(format(b.spent))+'</div><small>of '+esc(format(b.limit))+'</small><div class="progress" role="img" aria-label="'+Math.round(b.spent/b.limit*100)+'% used"><i class="'+(b.remaining<0?'over':'')+'" style="width:'+Math.min(100,b.spent/b.limit*100)+'%"></i></div><div class="budget-foot"><span class="'+(b.remaining<0?'negative':'positive')+'">'+esc(format(Math.abs(b.remaining)))+(b.remaining<0?' over budget':' left')+'</span><span><button class="text-btn" data-action="edit-budget" data-category="'+esc(b.category)+'">Edit</button><button class="text-btn danger" data-action="delete-budget" data-category="'+esc(b.category)+'">Delete</button></span></div></section>').join('')+'</div>':'<section class="panel">'+empty('No budgets this month','Choose a category and set a spending limit.')+'</section>');
}
function settings(){
  const locked=ledger.transactions.length>0||Object.values(ledger.budgets).some(b=>Object.keys(b).length);
  return '<div class="settings"><section class="panel"><h2>Workspace currency</h2><p>Choose the currency for this ledger. Amounts are not converted. '+(locked?'Currency is locked while records or budgets exist.':'You can change it before adding records.')+'</p><select id="currency" aria-label="Workspace currency" '+(locked?'disabled':'')+'>'+CURRENCIES.map(c=>'<option '+(c===ledger.currency?'selected':'')+'>'+c+'</option>').join('')+'</select></section><section class="panel"><h2>Backup & restore</h2><p>Financial records are stored in this browser only. Export a JSON backup regularly; clearing site data, using another browser, or changing the published website address may make the ledger unavailable. Backup files are not encrypted.</p><div class="action-row"><button class="primary" data-action="backup">Export JSON backup</button><button class="secondary" data-action="import">Restore backup</button><button class="secondary" data-action="export-all-csv">Export all CSV</button></div></section><section class="panel"><h2>Workspace data</h2><p>Demo loads fictional transactions only into an empty ledger. Clearing data removes all local transactions and budgets. Export a backup first.</p><div class="action-row"><button class="secondary" data-action="demo" '+(locked?'disabled':'')+'>Load demo data</button><button class="secondary danger" data-action="clear">Clear all data</button></div></section><section class="panel"><h2>About TraiOo Finance</h2><p>Version 1.0.0 · An original local-first personal finance tracker. No bank connection, cloud account, authentication or financial advice.</p><small>Private by design, not encrypted storage.</small></section></div>';
}
function render(){
  $('#page-title').textContent=({overview:'Overview',transactions:'Transactions',budgets:'Budgets',settings:'Settings'})[view];
  document.querySelectorAll('.nav-link').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  content.innerHTML=({overview,transactions,budgets,settings})[view]();
  if(view==='transactions'){
    $('#filter-type').value=filterType; $('#filter-period').value=allMonths?'all':'month'; renderTransactionRows();
    $('#search').addEventListener('input',e=>{query=e.target.value;renderTransactionRows();});
    $('#filter-type').addEventListener('change',e=>{filterType=e.target.value;renderTransactionRows();});
    $('#filter-period').addEventListener('change',e=>{allMonths=e.target.value==='all';renderTransactionRows();});
  }
  if(view==='settings')$('#currency').addEventListener('change',e=>{commit(createLedger(e.target.value),'Workspace currency updated.');render();});
}
function setCategories(type,selected){
  txForm.elements.category.replaceChildren(...CATEGORIES[type].map(c=>new Option(c,c)));
  if(selected)txForm.elements.category.value=selected;
}
function openTx(id){
  const t=ledger.transactions.find(x=>x.id===id);
  editing=t?.id||null;txForm.reset();txForm.querySelector('.form-error').textContent='';
  $('#transaction-heading').textContent=t?'Edit transaction':'Add transaction';
  $('#currency-label').textContent='('+ledger.currency+')';
  txForm.elements.type.value=t?.type||'expense';setCategories(t?.type||'expense',t?.category);
  txForm.elements.amount.value=t?minorToAmount(t.amount,ledger.currency):'';
  txForm.elements.description.value=t?.description||'';
  txForm.elements.date.value=t?.date||(month===localDate().slice(0,7)?localDate():month+'-01');
  txDialog.showModal();txForm.elements.amount.focus();
}
txForm.addEventListener('change',e=>{if(e.target.name==='type')setCategories(e.target.value);});
txForm.addEventListener('submit',e=>{
  e.preventDefault();
  try{
    const f=txForm.elements,t=validateTransaction({id:editing||crypto.randomUUID(),type:f.type.value,category:f.category.value,description:f.description.value,date:f.date.value,amount:amountToMinor(f.amount.value,ledger.currency)},ledger.currency);
    const transactions=editing?ledger.transactions.map(x=>x.id===editing?t:x):[...ledger.transactions,t];
    commit({...ledger,transactions},editing?'Transaction updated.':'Transaction added.');
    month=t.date.slice(0,7);txDialog.close();render();
  }catch(err){txForm.querySelector('.form-error').textContent=err.message;}
});
function openBudget(category){
  budgetForm.reset();budgetForm.querySelector('.form-error').textContent='';
  $('#budget-currency').textContent='('+ledger.currency+')';
  budgetForm.elements.category.replaceChildren(...CATEGORIES.expense.map(c=>new Option(c,c)));
  if(category)budgetForm.elements.category.value=category;
  budgetForm.elements.category.disabled=!!category;
  const old=ledger.budgets[month]?.[category];
  budgetForm.elements.amount.value=old?minorToAmount(old,ledger.currency):'';
  budgetDialog.showModal();budgetForm.elements.amount.focus();
}
budgetForm.addEventListener('submit',e=>{
  e.preventDefault();
  try{
    const f=budgetForm.elements, category=f.category.value, amount=amountToMinor(f.amount.value,ledger.currency);
    commit({...ledger,budgets:{...ledger.budgets,[month]:{...ledger.budgets[month],[category]:amount}}},'Budget saved.');
    budgetDialog.close();render();
  }catch(err){budgetForm.querySelector('.form-error').textContent=err.message;}
});
document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
function download(name,body,type){const url=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function csv(records){download('TraiOo-Finance-transactions.csv',toCSV(records,ledger.currency),'text/csv;charset=utf-8');notify('CSV export requested.');}
$('#new-transaction').addEventListener('click',()=>openTx());
$('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b)go(b.dataset.view);});
window.addEventListener('hashchange',()=>go(location.hash.slice(1)));
content.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');if(!b)return;
  const a=b.dataset.action;
  if(a==='prev'||a==='next'||a==='current'){month=a==='current'?localDate().slice(0,7):monthOffset(month,a==='prev'?-1:1);render();}
  else if(a==='transactions'){query='';filterType='all';allMonths=false;go(a);}
  else if(a==='settings')go(a);
  else if(a==='edit')openTx(b.dataset.id);
  else if(a==='delete'&&confirm('Delete this transaction?')){commit({...ledger,transactions:ledger.transactions.filter(t=>t.id!==b.dataset.id)},'Transaction deleted.');render();}
  else if(a==='add-budget')openBudget();
  else if(a==='edit-budget')openBudget(b.dataset.category);
  else if(a==='delete-budget'&&confirm('Remove this budget limit? Transactions will not be deleted.')){
    const next=structuredClone(ledger);delete next.budgets[month][b.dataset.category];if(!Object.keys(next.budgets[month]).length)delete next.budgets[month];commit(next,'Budget removed.');render();
  }
  else if(a==='demo'){
    if(ledger.transactions.length||Object.values(ledger.budgets).some(x=>Object.keys(x).length)){notify('Demo can only be loaded into an empty workspace.');return;}
    commit(demoLedger(month,ledger.currency),'Fictional demo records loaded.');go('overview');
  }
  else if(a==='backup'){download('TraiOo-Finance-backup.json',JSON.stringify(ledger,null,2),'application/json');notify('JSON backup export requested.');}
  else if(a==='import')$('#import-file').click();
  else if(a==='export-csv')csv(selectTransactions(ledger.transactions,{month:allMonths?'':month,type:filterType,search:query}));
  else if(a==='export-all-csv')csv(selectTransactions(ledger.transactions));
  else if(a==='clear'&&confirm('Permanently clear all transactions and budgets in this workspace? This cannot be undone.')){
    commit(createLedger(ledger.currency),'Workspace cleared.');render();
  }
});
$('#import-file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    if(file.size>10*1024*1024)throw Error('Backup exceeds 10 MB.');
    const next=validateLedger(JSON.parse(await file.text()));
    if(confirm('Restore this backup and replace your current transactions, budgets and currency?')){
      if(storageBlocked) {try{localStorage.setItem(KEY,JSON.stringify(next));storageBlocked=false;}catch{/* keep session-only warning */}}
      commit(next,'Backup restored.');render();
    }
  }catch(err){notify('Import failed: '+err.message);}
});
function theme(t){document.documentElement.dataset.theme=t;$('#theme-button').setAttribute('aria-label','Switch to '+(t==='dark'?'light':'dark')+' theme');try{localStorage.setItem(THEME,t);}catch{}}
let initialTheme='';try{initialTheme=localStorage.getItem(THEME)||'';}catch{}
theme(initialTheme==='dark'||initialTheme==='light'?initialTheme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
$('#theme-button').addEventListener('click',()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
$('#today').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
go(location.hash.slice(1)||'overview');if(startupError)notify(startupError);
