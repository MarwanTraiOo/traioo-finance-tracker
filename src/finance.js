export const VERSION = 1;
export const CURRENCIES = ['EGP','USD','EUR','GBP','SAR','AED','QAR','OMR','KWD','CAD','AUD','JPY'];
export const CATEGORIES = {
  expense: ['Food & drink','Transport','Shopping','Housing','Bills','Health','Education','Entertainment','Travel','Other'],
  income: ['Salary','Freelance','Business','Investment','Gift','Other']
};
export function localDate(d = new Date()) {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function monthOffset(month, n) {
  const [y,m] = month.split('-').map(Number);
  return localDate(new Date(y,m-1+n,1)).slice(0,7);
}
export function createLedger(currency = 'EGP') {
  return {version:VERSION,currency,transactions:[],budgets:{}};
}
export function currencyDigits(currency) {
  return new Intl.NumberFormat('en-US',{style:'currency',currency}).resolvedOptions().maximumFractionDigits;
}
export function amountToMinor(value, currency = 'EGP') {
  const s = String(value).trim(), digits = currencyDigits(currency);
  if (!new RegExp('^\\d{1,9}'+(digits ? '(?:\\.\\d{1,'+digits+'})?' : '')+'$').test(s)) throw Error('Enter a positive amount using up to '+digits+' decimal places.');
  const [whole, fraction=''] = s.split('.');
  const minor = Number(whole) * 10**digits + Number(fraction.padEnd(digits,'0'));
  if (!isAmount(minor,currency)) throw Error('Enter an amount greater than zero within the supported numeric range.');
  return minor;
}
export function minorToAmount(minor,currency) {return (minor/10**currencyDigits(currency)).toFixed(currencyDigits(currency));}
export function money(minor,currency) {
  return new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'}).format(minor/10**currencyDigits(currency));
}
function validDate(date) {
  if(typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(date+'T12:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0,10)===date;
}
const MAX_RECORDS = 10000;
function isAmount(n,currency) {return Number.isSafeInteger(n) && n>0 && n<=Math.min(Math.floor(Number.MAX_SAFE_INTEGER/MAX_RECORDS),999999999*10**currencyDigits(currency)+10**currencyDigits(currency)-1);}
export function validateTransaction(record,currency) {
  if (!record||typeof record.id!=='string'||!record.id||record.id.length>100||!Object.hasOwn(CATEGORIES,record.type)||!CATEGORIES[record.type].includes(record.category)||typeof record.description!=='string'||!record.description.trim()||record.description.length>120||!validDate(record.date)||!isAmount(record.amount,currency)) throw Error('Invalid transaction.');
  return {id:record.id,type:record.type,category:record.category,description:record.description.trim(),date:record.date,amount:record.amount};
}
export function validateLedger(data) {
  if(!data||data.version!==VERSION||!CURRENCIES.includes(data.currency)||!Array.isArray(data.transactions)||data.transactions.length>MAX_RECORDS||!data.budgets||typeof data.budgets!=='object'||Array.isArray(data.budgets)) throw Error('Unrecognized or incompatible backup.');
  const clean=createLedger(data.currency);
  const seen=new Set();
  for(const t of data.transactions) {
    const record=validateTransaction(t,data.currency);
    if(seen.has(record.id)) throw Error('Duplicate transaction ID.');
    seen.add(record.id); clean.transactions.push(record);
  }
  for(const [month,categories] of Object.entries(data.budgets)) {
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!categories||typeof categories!=='object'||Array.isArray(categories)) throw Error('Invalid budget month.');
    clean.budgets[month]={};
    for(const [category,amount] of Object.entries(categories)) {
      if(!CATEGORIES.expense.includes(category)||!isAmount(amount,data.currency)) throw Error('Invalid budget.');
      clean.budgets[month][category]=amount;
    }
  }
  return clean;
}
export function summarize(transactions, month) {
  const totals={income:0,expense:0,net:0,count:0,byCategory:{}};
  for(const t of transactions) {
    if(month&&!t.date.startsWith(month)) continue;
    totals[t.type]+=t.amount; totals.count++;
    if(t.type==='expense') totals.byCategory[t.category]=(totals.byCategory[t.category]||0)+t.amount;
  }
  totals.net=totals.income-totals.expense;
  return totals;
}
export function budgetStatus(ledger,month) {
  const spend=summarize(ledger.transactions,month).byCategory;
  return Object.entries(ledger.budgets[month]||{}).map(([category,limit])=>({category,limit,spent:spend[category]||0,remaining:limit-(spend[category]||0)}));
}
export function selectTransactions(transactions,{month='',type='all',search=''}={}) {
  const q=search.toLowerCase().trim();
  return transactions.filter(t=>(!month||t.date.startsWith(month))&&(type==='all'||t.type===type)&&(!q||[t.description,t.category].some(x=>x.toLowerCase().includes(q)))).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
}
export function toCSV(transactions,currency) {
  // Prevent spreadsheet formula execution when opening user-entered text.
  const cell=v=>{let s=String(v); if(/^[\s]*[=+@-]/.test(s)||/^[\t\r]/.test(s)) s="'"+s; return '"'+s.replaceAll('"','""')+'"';};
  const rows=[['Date','Type','Category','Description','Amount','Currency'],...transactions.map(t=>[t.date,t.type,t.category,t.description,minorToAmount(t.amount,currency),currency])];
  return rows.map(r=>r.map(cell).join(',')).join('\r\n');
}
export function demoLedger(month,currency='EGP') {
  const ledger=createLedger(currency);
  const r=[['income','Salary','Monthly salary',28000,1],['expense','Housing','Rent',6500,2],['expense','Food & drink','Groceries',1850,4],['expense','Transport','Fuel & rides',1200,6],['expense','Shopping','Headphones',2450,8],['expense','Bills','Internet & utilities',950,10],['income','Freelance','Design project',4200,12],['expense','Entertainment','Coffee & cinema',680,14],['expense','Food & drink','Dinner out',870,16],['expense','Health','Gym membership',800,18]];
  const factor=10**currencyDigits(currency);
  ledger.transactions=r.map(([type,category,description,amount,day],i)=>({id:'demo-'+i,type,category,description,amount:amount*factor,date:month+'-'+String(day).padStart(2,'0')}));
  for(let i=1;i<=5;i++){const m=monthOffset(month,-i);ledger.transactions.push({id:'demo-in-'+i,type:'income',category:'Salary',description:'Demo income',amount:(24000+i*600)*factor,date:m+'-01'},{id:'demo-out-'+i,type:'expense',category:'Other',description:'Demo expenses',amount:(14000+i*700)*factor,date:m+'-15'});}
  ledger.budgets[month]={'Food & drink':4500*factor,'Transport':1800*factor,'Shopping':2500*factor};
  return ledger;
}
