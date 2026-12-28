import test from 'node:test';
import assert from 'node:assert/strict';
import {amountToMinor,minorToAmount,createLedger,validateLedger,summarize,budgetStatus,selectTransactions,toCSV,monthOffset,demoLedger} from '../src/finance.js';
const sample={id:'1',type:'expense',category:'Food & drink',description:'Coffee',date:'2026-12-03',amount:15025};
test('currency-safe integer arithmetic and validation',()=>{
  assert.equal(amountToMinor('150.25','EGP'),15025);
  assert.equal(amountToMinor('0.001','KWD'),1);
  assert.equal(amountToMinor('125','JPY'),125);
  assert.equal(minorToAmount(15025,'EGP'),'150.25');
  for(const n of ['0','-1','1.234','Infinity','1e3','abc','1,000',''])assert.throws(()=>amountToMinor(n,'EGP'));
});
test('monthly totals, category spending, and other months',()=>{
  const income={...sample,id:'2',type:'income',category:'Salary',amount:30000};
  const old={...sample,id:'3',date:'2026-11-01'};
  assert.deepEqual(summarize([sample,income,old],'2026-12'),{income:30000,expense:15025,net:14975,count:2,byCategory:{'Food & drink':15025}});
});
test('budget status and remaining limit',()=>{
  const l={...createLedger(),transactions:[sample],budgets:{'2026-12':{'Food & drink':10000}}};
  assert.deepEqual(budgetStatus(l,'2026-12'),[{category:'Food & drink',limit:10000,spent:15025,remaining:-5025}]);
});
test('backup validation rejects duplicates, invalid date, currency, and categories',()=>{
  const l={...createLedger(),transactions:[sample]};
  assert.deepEqual(validateLedger(l),l);
  for(const malformed of [{...l,currency:'BTC'},{...l,transactions:[sample,sample]},{...l,transactions:[{...sample,date:'2026-02-30'}]},{...l,transactions:[{...sample,type:'bad'}]},{...l,budgets:{'2026-12':{'Salary':1000}}}]) assert.throws(()=>validateLedger(malformed));
});
test('search and transaction type filtering',()=>{
  assert.deepEqual(selectTransactions([sample],{search:'coFFee',type:'expense',month:'2026-12'}),[sample]);
  assert.deepEqual(selectTransactions([sample],{type:'income'}),[]);
});
test('CSV protects formulas and escapes quotation marks',()=>{
  const result=toCSV([{...sample,description:'=SUM(1,2)"'}],'EGP');
  assert.match(result,/"'=SUM\(1,2\)"""/);
  assert.match(result,/"150.25","EGP"/);
});
test('calendar rollover and demo data integrity',()=>{
  assert.equal(monthOffset('2026-01',-1),'2025-12');
  assert.equal(monthOffset('2026-12',1),'2027-01');
  assert.deepEqual(validateLedger(demoLedger('2026-12')),demoLedger('2026-12'));
});
