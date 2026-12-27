import { STATES, TYPES, LIMITS } from './constants.js';

const asciiUpper = value => value.replace(/[a-z]/g, c => c.toUpperCase());
const owns = (obj, key) => Object.hasOwn(obj, key);
const digits = /^\d+$/;
const letters = /^[A-Z]+$/;
const show = value => JSON.stringify(value.slice(0, 60));

function base(input, line) {
  const id = asciiUpper(input.trim());
  return { input, id, line, valid: false, kind: null, listing: null,
    state: null, year: null, companyType: null, industry: null, registration: null,
    errors: [], notes: [], duplicateOf: null };
}

// Exact length wins, then recognizable shape. This only selects a diagnostic,
// never determines validity.
function identify(id) {
  if (id.length === 21) return 'Company';
  if (id.length >= 12 || /^[LU]\d{4}/.test(id)) return 'Company';
  if (id.length === 8 || /^[A-Z]{3}[-\d]/.test(id) ||
      /^[A-Z]{2,4}[-–—]/.test(id)) return 'LLP';
  return null;
}

export function validateIdentifier(input, { line = 1, currentYear = new Date().getFullYear() } = {}) {
  const result = base(input, line);
  const { id, errors, notes } = result;
  result.kind = identify(id);
  if (!id) { errors.push('Enter a CIN or LLPIN.'); return result; }
  if (id !== input) notes.push('Outer whitespace and/or letter case normalized.');
  if (/\s/.test(id)) errors.push('Remove spaces or tabs inside the identifier. Use one identifier per line.');
  if (!/^[A-Z0-9-]+$/.test(id)) errors.push('Use only ASCII letters, digits and (for LLPIN) a standard hyphen.');
  if (result.kind === 'Company') {
    if (id.length !== 21) {
      errors.push(`CIN must contain 21 characters; found ${id.length}.`);
      return result;
    }
    const listing = id.slice(0, 1), industry = id.slice(1, 6),
      state = id.slice(6, 8), year = id.slice(8, 12),
      type = id.slice(12, 15), registration = id.slice(15);
    if (!['L','U'].includes(listing)) errors.push(`Listing code (1): expected L or U; found ${show(listing)}.`);
    else result.listing = listing === 'L' ? 'Listed' : 'Unlisted';
    if (!digits.test(industry)) errors.push(`Industry code (2–6): expected five digits; found ${show(industry)}.`);
    else result.industry = industry;
    if (!letters.test(state)) errors.push(`State code (7–8): expected two letters; found ${show(state)}.`);
    else if (!owns(STATES,state)) errors.push(`State code (7–8): unrecognized code ${state}.`);
    else result.state = STATES[state];
    if (!digits.test(year)) errors.push(`Year (9–12): expected four digits; found ${show(year)}.`);
    else if (+year < 1850 || +year > currentYear) errors.push(`Year (9–12): expected 1850–${currentYear}; found ${year}.`);
    else result.year = +year;
    if (!letters.test(type)) errors.push(`Company type (13–15): expected three letters; found ${show(type)}.`);
    else if (!owns(TYPES,type)) errors.push(`Company type (13–15): unrecognized code ${type}.`);
    else result.companyType = TYPES[type];
    if (!digits.test(registration)) errors.push(`Registration number (16–21): expected six digits; found ${show(registration)}.`);
    else result.registration = registration;
  } else if (result.kind === 'LLP') {
    if (id.length !== 8) errors.push(`LLPIN must contain 8 characters including the hyphen; found ${id.length}.`);
    if (/^[A-Z]{3}\d{4}$/.test(id)) errors.push('Missing hyphen after the first three letters. Example: AAA-1234.');
    else {
      if (!/^[A-Z]{3}/.test(id)) errors.push('LLPIN prefix (1–3): expected three letters.');
      if (id[3] !== '-') errors.push('LLPIN separator (4): expected a standard hyphen (-).');
      if (!/^\d{4}$/.test(id.slice(4))) errors.push('LLPIN number (5–8): expected exactly four digits.');
    }
    result.companyType = 'Limited liability partnership';
  } else {
    errors.push(`Unrecognized identifier (${id.length} characters). Use a 21-character CIN or an LLPIN like AAA-1234.`);
  }
  result.valid = errors.length === 0;
  return result;
}

export function analyzeBatch(text, options = {}) {
  if (text.length > LIMITS.characters) return { error: `Input exceeds ${LIMITS.characters.toLocaleString('en-IN')} characters. Split it into smaller batches.` };
  const entries = text.split(/\r\n|\n|\r/).map((input, i) => ({ input, line: i+1 })).filter(x => x.input.trim());
  if (!entries.length) return { error:'Paste at least one CIN or LLPIN to check.' };
  if (entries.length > LIMITS.rows) return { error:`Maximum ${LIMITS.rows.toLocaleString('en-IN')} identifiers per batch. Split the list and try again.` };
  const seen = new Map();
  const results = entries.map(({input,line}) => {
    const result = validateIdentifier(input, {...options,line});
    if (seen.has(result.id)) result.duplicateOf = seen.get(result.id);
    else seen.set(result.id, line);
    return result;
  });
  const valid = results.filter(r=>r.valid).length;
  return { results, total:results.length, valid, invalid:results.length-valid,
    duplicates:results.filter(r=>r.duplicateOf !== null).length };
}

// Quote all cells and neutralize spreadsheet formulas in untrusted input.
export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\s]*[=+\-@\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g,'""') + '"';
}
export function toCSV(results) {
  const headers = ['Line','Original input','Normalized identifier','Format status','Identifier type','Listing','State','Year','Company type','Industry code','Registration number','Errors','Duplicate of line'];
  const rows = results.map(r=>[r.line,r.input,r.id,r.valid?'Valid':'Invalid',
    r.kind??'',r.valid?(r.listing??'Not applicable'):'',r.valid?(r.state??'Not encoded'):'',
    r.valid?(r.year??'Not encoded'):'',r.valid?r.companyType:'',
    r.valid?r.industry:'',r.valid?r.registration:'',r.errors.join('; '),r.duplicateOf]);
  return [headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n');
}
