// CIN codes are not the same as modern ISO state abbreviations.
// Include legacy codes encountered in company records and documented variants.
export const STATES = Object.freeze({
  AN:'Andaman and Nicobar Islands', AP:'Andhra Pradesh', AR:'Arunachal Pradesh',
  AS:'Assam', BR:'Bihar', CH:'Chandigarh', CT:'Chhattisgarh', CG:'Chhattisgarh',
  DD:'Daman and Diu (legacy)', DL:'Delhi', DN:'Dadra and Nagar Haveli (legacy)',
  GA:'Goa', GJ:'Gujarat', HP:'Himachal Pradesh', HR:'Haryana',
  JH:'Jharkhand', JK:'Jammu and Kashmir', KA:'Karnataka', KL:'Kerala',
  LH:'Ladakh', LD:'Lakshadweep', MH:'Maharashtra', PN:'Maharashtra (Pune)',
  ML:'Meghalaya', MN:'Manipur', MP:'Madhya Pradesh', MZ:'Mizoram',
  NL:'Nagaland', OR:'Odisha', OD:'Odisha', PB:'Punjab', PY:'Puducherry', RJ:'Rajasthan',
  SK:'Sikkim', TN:'Tamil Nadu', TG:'Telangana', TR:'Tripura',
  UP:'Uttar Pradesh', UR:'Uttarakhand', UT:'Uttarakhand', WB:'West Bengal'
});
export const TYPES = Object.freeze({
  PLC:'Public limited company', PTC:'Private limited company',
  OPC:'One person company', GOI:'Central government company',
  SGC:'State government company', NPL:'Not-for-profit licensed company (Section 8 / legacy Section 25)',
  GAP:'General association (public)', GAT:'General association (private)',
  FTC:'Foreign company subsidiary (private)', FLC:'Financial lease company (public)',
  ULL:'Unlimited liability company (public)', ULT:'Unlimited liability company (private)'
});
export const LIMITS = Object.freeze({ rows:10000, characters:1000000, pageSize:25 });
export const SAMPLE = [
  'L17110MH1973PLC019786', 'U72200TN2020PTC123456', 'AAA-1234',
  'U74999DL2022OPC123456', 'U40102TG2014SGC094248',
  'U12345XX2020PTC123456', 'ABC1234'
].join('\n');
