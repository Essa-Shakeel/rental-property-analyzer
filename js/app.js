// UI wiring for Rental Property Analyzer.
import { $, money, pct, num, readForm, onInput, kpis, table, ready } from './ui.js';
import { lineChart } from './chart.js';
import { analyze } from './calc.js';

function render() {
  const r = analyze(readForm($('#inputs')));
  const oneRule = r.rentRule >= 0.01;

  kpis($('#kpis'), [
    { label: 'Cap rate', value: pct(r.capRate), tone: 'main' },
    { label: 'Cash flow per month', value: money(r.monthlyCashFlow), tone: r.monthlyCashFlow >= 0 ? 'good' : 'bad' },
    { label: 'Cash on cash return', value: r.coc === null ? 'n/a' : pct(r.coc) },
    { label: 'Debt coverage (DSCR)', value: r.dscr === null ? 'No loan' : num(r.dscr, 2) },
    { label: 'Gross rent multiplier', value: r.grm === null ? 'n/a' : num(r.grm, 1) },
    { label: '1% rule', value: `${pct(r.rentRule)} ${oneRule ? 'passes' : 'fails'}`, tone: oneRule ? 'good' : 'warn' },
  ]);

  const cash = r.monthlyCashFlow >= 0
    ? `After the mortgage the property clears ${money(r.monthlyCashFlow)} a month.`
    : `The mortgage costs ${money(-r.monthlyCashFlow)} a month more than the property brings in.`;
  const lender = r.dscr === null ? '' : ` Debt coverage of ${num(r.dscr, 2)} ${r.dscr >= 1.2 ? 'meets' : 'is below'} the 1.20 most lenders ask for.`;
  $('#verdict').textContent = cash + lender;

  const yrs = r.years;
  lineChart($('#chart'), {
    labels: yrs.map((y) => `Year ${y.year}`),
    series: [
      { name: 'Property value', data: yrs.map((y) => y.value) },
      { name: 'Equity', data: yrs.map((y) => y.equity) },
    ],
    y: (v) => money(v, 0),
  });

  table($('#table'), ['Year', 'Income', 'NOI', 'Cash flow', 'Value', 'Loan left', 'Equity'],
    yrs.map((y) => [num(y.year), money(y.income, 0), money(y.noi, 0), money(y.cashFlow, 0), money(y.value, 0), money(y.balance, 0), money(y.equity, 0)]),
    { num: [1, 2, 3, 4, 5, 6] });
}

onInput($('#inputs'), render);
render(); ready();
