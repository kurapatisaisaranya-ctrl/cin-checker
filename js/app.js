import { LIMITS, SAMPLE } from './constants.js';
import { analyzeBatch, toCSV } from './validator.js';

const $ = id => document.getElementById(id);
const input = $('identifiers');
let batch = null, filter = 'all', page = 0, checkedText = '';
const number = n => n.toLocaleString('en-IN');

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function updateCount() {
  const count = input.value.split(/\r\n|\n|\r/).filter(x=>x.trim()).length;
  $('count').textContent = `${number(count)} identifier${count===1?'':'s'}`;
}
function showError(message='') {
  $('input-error').textContent = message;
  $('input-error').hidden = !message;
  input.setAttribute('aria-invalid', String(!!message));
}
function resetResults(message='Your decoded identifiers will appear here.') {
  batch = null; page = 0; filter = 'all';
  $('result-content').hidden = true; $('download').hidden = true;
  $('empty').hidden = false; $('result-subtitle').textContent = message;
  $('result-list').replaceChildren();
  $('announcement').textContent = '';
}
function onInput() {
  updateCount(); showError();
  if (batch && input.value !== checkedText) resetResults('Input changed. Check identifiers again for updated results.');
}
function row(r) {
  const article = el('article','result-item');
  const top = el('div','result-row'), left = el('div');
  const displayId = r.id.length > 160 ? r.id.slice(0,160)+'…' : r.id;
  left.append(el('code','identifier',displayId), el('div','line-label',
    `Line ${r.line} · ${r.kind ?? 'Unknown identifier'}${r.duplicateOf!==null?' · Duplicate of line '+r.duplicateOf:''}`));
  top.append(left,el('span',`badge badge-${r.valid?'valid':'invalid'}`,r.valid?'✓ Valid format':'× Invalid'));
  article.append(top);
  if (r.valid) {
    const fields = el('dl','fields');
    const data = [
      ['Entity',r.kind],
      ['Listing status',r.listing ?? 'Not applicable'],
      ['State',r.state ?? 'Not encoded'],
      ['Incorporation year',r.year ?? 'Not encoded'],
      ['Company type',r.companyType],
      ...(r.kind==='Company' ? [['Industry code',r.industry],['Registration number',r.registration]] : [])
    ];
    for (const [label,value] of data) {
      const field = el('div');
      field.append(el('dt',null,label),el('dd',null,String(value)));
      fields.append(field);
    }
    article.append(fields);
    if (r.kind==='LLP') article.append(el('p','details-note','LLPINs do not contain state, year or listing information. Use MCA master data for registration details.'));
  } else {
    const list = el('ul','error-list');
    for (const error of r.errors) list.append(el('li',null,error));
    article.append(list);
    if (r.id.length>160) article.append(el('p','details-note','Identifier shortened for display. The CSV contains the complete input.'));
  }
  for (const note of r.notes) article.append(el('p','details-note',note));
  return article;
}
function render() {
  if (!batch) return;
  const visible = batch.results.filter(r=>filter==='all' || (filter==='valid'?r.valid:!r.valid));
  const pages = Math.max(1,Math.ceil(visible.length/LIMITS.pageSize));
  page = Math.min(page,pages-1);
  const start = page*LIMITS.pageSize, end = Math.min(start+LIMITS.pageSize,visible.length);
  const fragment = document.createDocumentFragment();
  if (!visible.length) fragment.append(el('p','no-matches','No identifiers match this filter.'));
  else for (const result of visible.slice(start,end)) fragment.append(row(result));
  $('result-list').replaceChildren(fragment);
  $('range').textContent = visible.length?`${number(start+1)}–${number(end)} of ${number(visible.length)}`:'0 results';
  $('pagination').hidden = pages===1;
  $('page-info').textContent = `Page ${number(page+1)} of ${number(pages)}`;
  $('prev').disabled = page===0; $('next').disabled = page===pages-1;
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
}
function check(event) {
  event?.preventDefault();
  const result = analyzeBatch(input.value);
  if (result.error) { resetResults(); showError(result.error); input.focus(); return; }
  showError(); batch = result; checkedText = input.value; filter='all'; page=0;
  $('empty').hidden=true; $('result-content').hidden=false; $('download').hidden=false;
  for (const key of ['total','valid','invalid']) $(key).textContent=number(batch[key]);
  $('result-subtitle').textContent = batch.duplicates
    ? `${number(batch.duplicates)} duplicate line(s) retained. Results are in input order.`
    : 'Format validation complete. Results are in input order.';
  $('announcement').textContent = `${batch.total} checked: ${batch.valid} valid format, ${batch.invalid} invalid.`;
  render();
}
$('checker').addEventListener('submit',check);
input.addEventListener('input',onInput);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)) check(e)});
$('sample').addEventListener('click',()=>{input.value=SAMPLE;onInput();check();});
$('clear').addEventListener('click',()=>{input.value='';onInput();resetResults();input.focus()});
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;page=0;render()}));
$('prev').addEventListener('click',()=>{if(page>0){page--;render()}});
$('next').addEventListener('click',()=>{page++;render()});
$('download').addEventListener('click',()=>{
  if(!batch)return;
  const url=URL.createObjectURL(new Blob(['\uFEFF',toCSV(batch.results)],{type:'text/csv;charset=utf-8'}));
  const link=el('a'); link.href=url;link.download='cin-check-results.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
