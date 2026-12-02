// Rental property analysis. No DOM: unit-tested in Node. Percent inputs (5 = 5%) are converted here.
import { pmt, pv, periodicRate } from './fin.js';

/**
 * Analyze a rental. Keys: price, downPct, closing, rate, amort (years), rent (monthly), other (monthly),
 * vacancy %, tax (yearly), insurance (yearly), utilities (monthly), hoa (monthly), maintPct %, mgmtPct %
 * (both of effective income), rentGrowth %, appreciation %.
 * Mortgage: Canadian semi-annual compounding, periodicRate(rate, 2, 12). Blank rates give 0, never NaN.
 */
export function analyze(d = {}) {
  const n = (k) => Math.max(0, Number(d[k]) || 0);
  const price = n('price');
  const loan = price * (1 - Math.min(1, n('downPct') / 100));
  const cash = price * Math.min(1, n('downPct') / 100) + n('closing');
  const i = periodicRate(n('rate') / 100, 2, 12);
  const months = Math.max(12, Math.round(n('amort') * 12));
  const payment = loan > 0 ? pmt(i, months, loan) : 0;
  const debt = payment * 12;

  const gross = (n('rent') + n('other')) * 12;
  const egi = gross * (1 - Math.min(1, n('vacancy') / 100));
  const fixed = n('tax') + n('insurance') + (n('utilities') + n('hoa')) * 12;
  const varPct = (n('maintPct') + n('mgmtPct')) / 100;
  const noi = egi - fixed - egi * varPct;

  // Costs that scale with rent grow with rentGrowth; the percentage costs follow income.
  const g = 1 + n('rentGrowth') / 100;
  const a = 1 + n('appreciation') / 100;
  const years = [1, 2, 3, 4, 5].map((y) => {
    const f = g ** (y - 1);
    const income = egi * f;
    const yNoi = income - fixed * f - income * varPct;
    const value = price * a ** y;
    const balance = loan > 0 ? pv(i, Math.max(0, months - 12 * y), payment) : 0;
    return { year: y, income, noi: yNoi, cashFlow: yNoi - debt, value, balance, equity: value - balance };
  });

  return {
    loan,
    cash,
    payment,
    debt,
    gross,
    egi,
    opex: egi - noi,
    noi,
    capRate: price > 0 ? noi / price : 0,
    cashFlow: noi - debt,
    monthlyCashFlow: (noi - debt) / 12,
    coc: cash > 0 ? (noi - debt) / cash : null, // null when no cash is in the deal
    dscr: debt > 0 ? noi / debt : null, // null when there is no loan
    grm: gross > 0 ? price / gross : null,
    rentRule: price > 0 ? n('rent') / price : 0, // the 1% rule compares this with 0.01
    years,
  };
}
