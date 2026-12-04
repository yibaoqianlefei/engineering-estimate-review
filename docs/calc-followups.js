'use strict';

window.createCalcFollowups = ({ main, escape, draft, save, sound }) => {
  const currency = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const whole = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
  const rounded = value => Math.round((value + Number.EPSILON) * 100) / 100;
  const fmt = value => currency.format(value);

  function table(caption, headers, rows) {
    return `<div class="scroll-table" tabindex="0" role="region" aria-label="${escape(caption)}"><table class="followup-table">
      <caption>${escape(caption)}</caption><thead><tr>${headers.map(header => `<th scope="col">${escape(header)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${escape(label)}</th>${cells.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function section(title, body) {
    return `<details id="math-followup" class="math-followup"><summary>${escape(title)}</summary><div class="followup-content">${body}</div></details>`;
  }

  const base = 1170000;
  const labor = 300000;
  const management = rounded(base * .08);
  const profit = rounded((base + management) * .05);
  const fees = rounded(labor * .05);
  const pretax = base + management + profit + fees;
  const tax = rounded(pretax * .09);
  const total = pretax + tax;
  const charges = [
    { key: 'management', name: '企业管理费', result: management, equation: `${whole.format(base)} × 8%`, why: '企业管理费以人材机合计为基数。' },
    { key: 'profit', name: '利润', result: profit, equation: `(${whole.format(base)} ＋ ${whole.format(management)}) × 5%`, why: '本续问的利润基数由人材机和管理费组成。' },
    { key: 'fees', name: '规费', result: fees, equation: `${whole.format(labor)} × 5%`, why: '5% 乘的是原人材机费用里包含的人工费。' },
    { key: 'pretax', name: '税前造价', result: pretax, equation: [base, management, profit, fees].map(value => whole.format(value)).join(' ＋ '), why: '人工费已经包含在人材机内，汇总时只把新算出的费用加进去。' },
    { key: 'tax', name: '税金', result: tax, equation: `${whole.format(pretax)} × 9%`, why: '算齐规费在内的税前费用，再用本续问题设税率。' },
    { key: 'total', name: '含税建筑工程造价', result: total, equation: `${whole.format(pretax)} ＋ ${fmt(tax)}`, why: '税前合计加本续问税金，得到含税总额。' },
  ];

  function grade(field, value) {
    const actual = window.parseStudyNumber(value);
    if (!Number.isFinite(actual)) return '';
    return Math.abs(actual - field.result) < .000001 ? '正确' : '再看基数或计算结果';
  }

  function office() {
    const record = draft();
    return section('额外续问｜把人材机费用算到含税造价', `
      <p>原题已算出拟建办公楼人材机费用 <strong>1,170,000 元</strong>。课件最后一句提出继续计费，原题还缺人工费金额、各项取费基数和费率。</p>
      <h3>续问补充条件</h3>
      <p>以下数据和口径专用于这道练习。人材机费用中的人工费为 300,000 元，金额单位为元。</p>
      <ul class="followup-conditions">
        <li><strong>企业管理费</strong>按人材机费用的 8% 计取。</li>
        <li><strong>利润</strong>按人材机费用与企业管理费之和的 5% 计取。</li>
        <li><strong>规费</strong>按人工费的 5% 计取。</li>
        <li><strong>税金</strong>按含规费的税前造价的 9% 计取。</li>
      </ul>
      <p>求这四项费用、税前造价和含税建筑工程造价。金额保留两位小数。</p>
      <form class="followup-form" id="office-followup">
        <div class="followup-inputs">${charges.map(field => {
          const value = record.values[field.key] ?? '';
          return `<label>${escape(field.name)}（元）<input class="number-answer" type="text" inputmode="decimal" autocomplete="off" maxlength="28" data-followup-field="${field.key}" aria-describedby="followup-${field.key}-status" value="${escape(value)}">
          <span class="followup-field-status" id="followup-${field.key}-status">${escape(record.checked ? grade(field, value) : '')}</span></label>`;
        }).join('')}</div>
        <div class="round-actions"><button type="submit" class="primary">核对续问</button><p class="followup-result" role="status" tabindex="-1"></p></div>
      </form>
      <details class="followup-answer"><summary>查看老师的逐项取费过程</summary>
        ${table('取费与汇总（元）', ['费用', '算式', '金额', '为什么'], charges.map(field => [field.name, field.equation, fmt(field.result), field.why]))}
        <p>写取费式前，先从题目圈出每项的基数。按题设先算管理费、利润和规费，再汇总税前金额并计算税金。</p>
      </details>`);
  }

  function productionCapacity() {
    return section('算式补充｜写出已知金额和目标期系数',
      '<p class="followup-equation">28,000 × (45 ÷ 30)^0.81 ≈ 38,885.88 万元（2004 年价格）。</p><p>2014 年金额为同价估算乘 2004–2014 的累计价格系数。题干的 1.20 属于 1998–2008，覆盖不了全部目标期。</p><details class="followup-answer"><summary>对照课件原解的附加假设</summary><p>若补充假设 2004–2014 每年的乘数都是 1.20，则 28,000 × (45 ÷ 30)^0.81 × 1.20¹⁰ ≈ 240,771.13 万元。</p></details>');
  }

  function comparable() {
    return section('算式核对｜差异系数取整前后',
      '<p>五项分别配对相乘再相加，综合差异系数是 1.2067。</p><p class="followup-equation">按题干保留中间精度，560 × 1.2067＝675.752，取两位为 675.75 元/m²。</p><details class="followup-answer"><summary>对照课件原解的中间舍入</summary><p>课件把系数先取 1.21，实际乘积为 677.60 元/m²。课件打印的 677.8 与原解自己的算式不符。</p></details>');
  }

  function reserves() {
    const header = ['年份', '涨价指数', '题干投入', '题干价差', '原解投入', '原解价差'];
    const shares = [.2, .6, .2];
    const rows = shares.map((share, i) => {
      const exponent = 1.5 + i;
      const factor = 1.07 ** exponent - 1;
      return [`第 ${i + 1} 年`, exponent, fmt(11025 * share), fmt(11025 * share * factor), fmt(10500 * share), fmt(10500 * share * factor)];
    });
    return section('核算补充｜分年列出两种价差口径',
      `<p>按题干的 1,500 万元及年中投入假定计算，静态投资为 11,025 万元，三年价差合计 2,043.80 万元。课件原解的 1,000 万元列在右侧供对照。</p>
      ${table('逐年价差（万元）', header, [...rows, ['合计价差', '—', '—', '2,043.80', '—', '1,946.47']])}
      <p>每年价差＝当年投入 × (1.07^涨价指数 − 1)。表中各年展示到两位，合计按各年未取整数值计算。</p>`);
  }

  function classroom() {
    const costs = [[120,980],[160,2500],[150,6800],[280,3300],[40,1100],[90,1800],[40,4500],[35,5600]];
    const a = costs.reduce((sum, [units, price]) => sum + units * price, 0);
    const b = 672000;
    const p = (a + b) * .07;
    const beforeTax = a + b + p;
    const taxFromQuestion = a * .03413;
    const taxFromAnswer = beforeTax * .03413;
    const questionTotal = beforeTax + taxFromQuestion;
    const answerTotal = beforeTax + taxFromAnswer;
    return section('原题核算｜两种税基分别算完整',
      `<p>第 8 页明确用人材机合计计税，按表中左栏核对。题干未给利润基数，利润沿用第 9 页的 A＋B。右栏供查看课件原解的差异。</p>
      ${table('教学楼概算双口径', ['计算项', '按第 8 页题干', '按第 9 页原解税基复算'], [
        ['人材机合计 A（元）', fmt(a), fmt(a)],
        ['企业管理费和规费 B（元）', fmt(b), fmt(b)],
        ['利润 C＝(A＋B) × 7%（元）', fmt(p), fmt(p)],
        ['税基（元）', 'A＝' + fmt(a), '(A＋B＋C)＝' + fmt(beforeTax)],
        ['税金 D＝税基 × 3.413%（元）', fmt(taxFromQuestion), fmt(taxFromAnswer)],
        ['总价 A＋B＋C＋D（元）', fmt(questionTotal), fmt(answerTotal)],
        ['总价 ÷ 5,600 m²（元/m²）', fmt(questionTotal / 5600), fmt(answerTotal / 5600)],
      ])}<p>表中为复算值。按第 9 页原表取到整元，概算总价为 4,111,382 元。工程量乘题表的元单价，所以这里按元列总价。</p>`);
  }

  function loanInterest() {
    let opening = 0;
    let sum = 0;
    const rows = [600,500,800].map((loan, index) => {
      const start = opening;
      const interest = (start + loan / 2) * .1;
      sum += interest;
      opening += loan + interest;
      return [`第 ${index + 1} 年`, fmt(start), fmt(loan), `(${fmt(start)} ＋ ${whole.format(loan)} ÷ 2) × 10%＝${fmt(interest)}`, fmt(opening)];
    });
    return section('原题补算｜把三年贷款利息逐年列出来',
      `<p>题干未给每年具体借款时点。按课件均衡发放假定，每年用期初本息加本年借款的一半计息。期末余额加上全部新借款与当期利息，再带入下一年。</p>
      ${table('建设期贷款与利息（万元）', ['年份', '期初累计本息', '本年新借款', '利息算式', '期末本息'], rows)}
      <p class="followup-equation">三年利息合计＝30.00 ＋ 88.00 ＋ 161.80＝${fmt(sum)} 万元。</p>`);
  }

  function payment() {
    const oldPrice = 26.48;
    const newPrice = rounded(19.69 * (1 + .2098 * 1.1) * (1 + .075 * 1.2) * (1 + .0341));
    const quantities = [500,1200,700,800];
    const before = quantities.slice(0,-1).reduce((sum, value) => sum + value, 0);
    const difference = rounded((newPrice - oldPrice) * before);
    const tableFor = final => {
      const rows = quantities.map((units, index) => {
        const end = index === quantities.length - 1;
        const price = final || end ? newPrice : oldPrice;
        const compensation = end && !final ? difference : 0;
        const amount = rounded(units * price + compensation);
        const retained = rounded(amount * .03);
        return { label: `${index + 1} 月`, equation: `${whole.format(units)} × ${fmt(price)}${compensation ? ' ＋ ' + fmt(compensation) : ''}`,
          amount, retained, actual: rounded(amount - retained) };
      });
      const sum = key => fmt(rows.reduce((total, row) => total + row[key], 0));
      const caption = final ? '按新价统一归算（元）' : '前三月按旧价，第四月调差（元）';
      return table(caption, ['月份', '应付款算式', '工程应付款', '扣保修金 3%', '实际应付款'], [
        ...rows.map(row => [row.label, row.equation, fmt(row.amount), fmt(row.retained), fmt(row.actual)]),
        ['合计', '—', sum('amount'), sum('retained'), sum('actual')],
      ]);
    };
    return section('原题补算｜把四个月应付款和实付款逐月列全',
      `<p>按课件条件，累计工程量比计划减少 25.58%，超过 15%。新全费用单价先取到分，得到 <strong>${fmt(newPrice)} 元/m³</strong>。</p>
      <p class="followup-equation">新单价＝19.69 × (1 ＋ 20.98% × 1.1) × (1 ＋ 7.5% × 1.2) × (1 ＋ 3.41%)。</p>
      <p>按题干要求，四个月全部实际工程量最终用新价。每月金额按新价先算应付，再扣 3% 保修金。</p>
      ${tableFor(true)}
      <details class="followup-answer"><summary>若前三月已按旧价签付，查看第四月调差</summary><p>这套表以第四月才确认新价为附加条件。第 4 月应付加上前 ${whole.format(before)} m³ 的单价差，共 ${fmt(difference)} 元。先合并当月款和补差，再扣保修金，两张表的合计相同。</p>${tableFor(false)}</details>`);
  }

  const pages = { 1: productionCapacity, 2: office, 3: comparable, 6: reserves, 8: classroom, 9: classroom, 10: loanInterest, 11: payment };
  const render = index => pages[index + 1]?.() ?? '';

  main.addEventListener('input', event => {
    const field = event.target.dataset.followupField;
    if (!field) return;
    const record = draft();
    record.values[field] = event.target.value;
    record.checked = false;
    event.target.form.querySelector('.followup-result').textContent = '';
    event.target.form.querySelector(`#followup-${field}-status`).textContent = '';
    save();
  });

  main.addEventListener('submit', event => {
    if (event.target.id !== 'office-followup') return;
    event.preventDefault();
    const record = draft();
    record.checked = true;
    let correct = 0;
    for (const field of charges) {
      const verdict = grade(field, record.values[field.key]);
      if (verdict === '正确') correct += 1;
      event.target.querySelector(`#followup-${field.key}-status`).textContent = verdict || '待填写金额';
    }
    const output = event.target.querySelector('.followup-result');
    output.textContent = `已算对 ${correct} / ${charges.length} 项。`;
    output.focus({ preventScroll: true });
    if (correct === charges.length) sound('success');
    save();
  });

  return { render };
};
