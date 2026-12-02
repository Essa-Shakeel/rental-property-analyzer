import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../js/calc.js';
import { periodicRate } from '../js/fin.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

// Hand-worked deal, used across tests: $400,000 price, 20% down, $8,000 closing, 0% rate, 25 years,
// rent $2,500/mo, 5% vacancy, tax $4,800/yr, insurance $1,200/yr, maintenance 5%.
const deal = {
  price: 400000, downPct: 20, closing: 8000, rate: 0, amort: 25, rent: 2500,
  vacancy: 5, tax: 4800, insurance: 1200, maintPct: 5,
};

test('NOI $24,000 on a $400,000 price is a 6% cap rate', () => {
  // Gross 2,500 x 12 = 30,000. Vacancy 5% leaves 28,500. Less tax 4,500 = NOI 24,000.
  const r = analyze({ price: 400000, rent: 2500, vacancy: 5, tax: 4500 });
  near(r.noi, 24000);
  near(r.capRate, 0.06, 1e-9);
});

test('semi-annual mortgage compounding: effective monthly rate of 5% is 0.412393%', () => {
  // (1 + 0.05/2)^(2/12) - 1 = 1.025^(1/6) - 1 = 0.0041239
  near(periodicRate(0.05, 2, 12), 0.0041239, 1e-6);
});

test('$300,000 at 5% (semi-annual), 25 years: payment about $1,744.81 a month', () => {
  // P x i / (1 - (1 + i)^-300), i = 0.0041239, (1 + i)^300 = 1.025^50 = 3.437109
  const r = analyze({ price: 300000, downPct: 0, rate: 5, amort: 25 });
  near(r.payment, 1744.81, 0.5);
  near(r.debt, r.payment * 12, 1e-9);
});

test('realistic deal: NOI 21,075, cash flow 8,275, cash on cash 9.40%, DSCR 1.65', () => {
  // Gross 30,000, effective 28,500. Costs 4,800 + 1,200 + 5% x 28,500 (1,425) = 7,425. NOI 21,075.
  // Loan 320,000 at 0% over 25 years = 12,800 a year. Cash flow 8,275. Cash in 80,000 + 8,000 = 88,000.
  const r = analyze(deal);
  near(r.noi, 21075);
  near(r.debt, 12800);
  near(r.cashFlow, 8275);
  near(r.coc, 8275 / 88000, 1e-9);
  near(r.dscr, 21075 / 12800, 1e-9);
  near(r.grm, 400000 / 30000, 1e-9);
  near(r.rentRule, 0.00625, 1e-9);
});

test('year 2 with 2% rent growth: NOI 21,496.50', () => {
  // Income 28,500 x 1.02 = 29,070. Fixed 6,000 x 1.02 = 6,120. Percentage costs 5% of 29,070 = 1,453.50.
  const r = analyze({ ...deal, rentGrowth: 2 });
  near(r.years[1].noi, 21496.5);
});

test('five-year value and equity at 3% appreciation', () => {
  // Value 400,000 x 1.03^5 = 463,709.63. Loan left after 60 payments: 320,000 - 5 x 12,800 = 256,000.
  // Equity 463,709.63 - 256,000 = 207,709.63.
  const y5 = analyze({ ...deal, appreciation: 3 }).years[4];
  near(y5.value, 463709.63);
  near(y5.balance, 256000);
  near(y5.equity, 207709.63);
});

test('empty input gives zeros and nulls, never NaN', () => {
  const r = analyze({});
  assert.equal(r.noi, 0);
  assert.equal(r.capRate, 0);
  assert.equal(r.coc, null);
  assert.equal(r.dscr, null);
  assert.equal(r.grm, null);
  assert.ok(r.years.every((y) => Number.isFinite(y.equity)));
});
