import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIdentifier as validate, analyzeBatch, toCSV, csvCell } from '../js/validator.js';
import { STATES, TYPES, LIMITS } from '../js/constants.js';
const cin='L17110MH1973PLC019786';
const v=id=>validate(id,{currentYear:2026});
test('example CIN decodes all six segments',()=>{
  const r=v(cin);
  assert.equal(r.valid,true);
  assert.deepEqual([r.kind,r.listing,r.industry,r.state,r.year,r.companyType,r.registration],
    ['Company','Listed','17110','Maharashtra',1973,'Public limited company','019786']);
});
test('LLPIN is 8 characters including hyphen; no fabricated metadata',()=>{
  const r=v('AAA-1234');
  assert.equal(r.valid,true);assert.equal(r.kind,'LLP');
  for(const key of ['state','listing','year','industry','registration']) assert.equal(r[key],null);
  assert.equal(r.companyType,'Limited liability partnership');
});
test('case and surrounding whitespace normalized; internal whitespace rejected',()=>{
  assert.equal(v('  l17110mh1973plc019786 ').id,cin);
  assert.equal(v('  aaa-1234 ').valid,true);
  assert.equal(v('L17110 MH1973PLC019786').valid,false);
});
test('historical real CINs and regional variants',()=>{
  for(const id of ['U74999RJ1857PLC000649','L50403WB1862PLC000114','U22211PN1872PTC000006','U27300CT2021PTC011308','U40300UR2016PTC007004','U40102TG2014SGC094248','U52399LH2022PTC011300','U85500OD2024PTC044671']) assert.equal(v(id).valid,true,id);
});
test('state and company code dictionaries cover all supported values',()=>{
  for(const code of Object.keys(STATES)) assert.equal(v('U72200'+code+'2020PTC123456').state,STATES[code]);
  for(const code of Object.keys(TYPES)) assert.equal(v('U72200TN2020'+code+'123456').companyType,TYPES[code]);
});
test('public and listed are independent',()=>{
  assert.equal(v('U72200TN2020PLC123456').listing,'Unlisted');
  assert.equal(v('U72200TN2020PLC123456').valid,true);
});
test('reports multiple invalid segments in one pass',()=>{
  const r=v('X17A10XX2099ZZZ01A786');
  assert.equal(r.valid,false);assert.equal(r.errors.length,6);
  for(const word of ['Listing','Industry','State','Year','Company type','Registration']) assert.ok(r.errors.some(e=>e.includes(word)));
});
test('unknown types and states are precise',()=>{
  assert.match(v('U72200XX2020PTC123456').errors.join(),/unrecognized code XX/);
  assert.match(v('U72200TN2020ZZZ123456').errors.join(),/unrecognized code ZZZ/);
});
test('year lower bound, future, digit validation and clock injection',()=>{
  for(const year of ['0000','1849','2027','20A0']) assert.equal(v('U72200TN'+year+'PTC123456').valid,false);
  assert.equal(v('U72200TN2026PTC123456').valid,true);
  assert.equal(validate('U72200TN2027PTC123456',{currentYear:2027}).valid,true);
});
test('malformed CIN length and LLPIN variants',()=>{
  assert.match(v(cin.slice(0,-1)).errors.join(),/21 characters/);
  for(const id of ['AAA1234','AA-1234','AAA–1234','AAA-123','AAA-12345','AA1-1234','AAA-12A4','AAAA-1234']) assert.equal(v(id).valid,false,id);
  assert.match(v('AAA1234').errors.join(),/Missing hyphen/);
  assert.equal(v('ZZZ-0001').valid,true);
});
test('unicode cannot become ASCII via uppercasing',()=>{
  assert.equal(v('Aß-1234').valid,false);
  assert.equal(v('ＡＡＡ-１２３４').valid,false);
});
test('blank and unknown inputs',()=>{
  for(const id of ['','   ','hello','123','<script>alert(1)</script>']) assert.equal(v(id).valid,false);
  assert.ok(analyzeBatch(' \n\t\r\n').error);
});
test('mixed newline batch retains line numbers, input order and duplicates',()=>{
  const r=analyzeBatch(cin+'\r\n\n aaa-1234 \rAAA-1234\ninvalid');
  assert.deepEqual([r.total,r.valid,r.invalid,r.duplicates],[4,3,1,1]);
  assert.deepEqual(r.results.map(x=>x.line),[1,3,4,5]);
  assert.equal(r.results[2].duplicateOf,3);
});
test('large input is bounded; 10,000 entries supported',()=>{
  const text=Array(LIMITS.rows).fill(cin).join('\n');
  assert.equal(analyzeBatch(text).total,LIMITS.rows);
  assert.ok(analyzeBatch(text+'\n'+cin).error);
  assert.ok(analyzeBatch('x'.repeat(LIMITS.characters+1)).error);
});
test('CSV quotes, leading zeros, untrusted formulas and blank unencoded fields',()=>{
  assert.equal(csvCell('a"b'),'"a""b"');
  assert.equal(csvCell('=SUM(1,2)'),'"\'=SUM(1,2)"');
  const data=toCSV(analyzeBatch(cin+'\nAAA-1234\n=1+1').results);
  assert.match(data,/"019786"/);
  assert.match(data,/"Not encoded"/);
  assert.match(data,/"'=1\+1"/);
});
