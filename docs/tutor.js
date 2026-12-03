'use strict';

const lessons = {
  1: {
    cue: '题目给了两期生产能力、生产能力指数和价格指数。先算规模变化，再把投资换算到目标年份。',
    question: '第一步用哪个比值？', options: ['45 ÷ 30', '30 ÷ 45', '2014 ÷ 2004'], correct: 0,
    why: '以已建项目为基准，所以用拟建能力除以已建能力。',
    steps: [
      ['先把规模换过去', '两座工厂的产能单位相同，直接取比。0.81 是规模指数，要作为幂。', '规模因素＝(45 ÷ 30)^0.81'],
      ['再处理价格年份', '2004 到 2014 相差 10 年。课件原解把 1.20 作为每年的乘数，逐年累乘。', '按课件原解取 (1.20)^10'],
      ['最后合在一起', '用老项目投资乘规模因素和价格因素，金额沿用万元。', '28000 × (45 ÷ 30)^0.81 × (1.20)^10 ≈ 240771.13 万元'],
    ],
    takeaway: '先确认产能比的分子分母，再确认价格系数是逐年的，还是已经覆盖整段期间。',
    note: '原题写的造价指数期间是 1998–2008，而项目年份是 2004 和 2014。上面的数值按课件原解采用 1.20 的十次方。',
  },
  2: {
    cue: '原题只换了基础，其他结构相同。先改每平方米的指标，再乘新楼面积。',
    question: '原指标 378 元/m² 里面已经包含什么？', options: ['新基础的 51 元/m²', '旧基础的 39 元/m²', '新楼的 3000 m²'], correct: 1,
    why: '原指标来自旧楼，已经含有旧基础，所以要先减旧项。',
    steps: [
      ['找出原指标和替换项', '378 是旧楼的单位人材机费用。39 是已经含在其中的旧基础费用，51 是新基础费用，三项的单位相同。', '原指标 378，扣 39，补 51（元/m²）'],
      ['在同一单位上换基础', '先从原指标扣掉旧基础，再补入新基础，其他部分继续保留。', '378 − 39 + 51 = 390 元/m²'],
      ['乘拟建项目规模', '单位指标已经调整好，再乘新楼面积 3000 m²。题目这里问的是人材机费用。', '390 × 3000 = 1,170,000 元'],
    ],
    takeaway: '遇到“只换部分结构”，先在同一单位上减旧加新，再按新工程量放大。',
  },
  3: {
    cue: '题目按人工费、材料费等给了五组比重和差异系数。每一组先配对相乘。',
    question: '五个系数应当怎么合成？', options: ['五项等权平均', '先相乘，再取倒数', '各项比重乘对应系数，再求和'], correct: 2,
    why: '原工程中各项费用的比重不同，合成时每项承担的权重也不同。',
    steps: [
      ['按题干顺序配对', '按人工、材料、机械、企业管理、其他费的顺序对应五组数据，先检查比重合计。', '18% + 55% + 6% + 3% + 18% = 100%'],
      ['求综合差异系数', '每个系数只用于对应的一项。此处先写完整算式，避免串位。', '18%×1.91 + 55%×1.03 + 6%×1.79 + 3%×1.02 + 18%×0.88 = 1.2067'],
      ['调整原项目单位造价', '原解把中间系数取为 1.21。把整数部分与 0.21 分开算，再相加，可以检查最后乘法。', '560 × 1.21 = 560 + 117.60 = 677.60 元/m²'],
    ],
    takeaway: '见到“各项占比”和“各项差异系数”，用一项比重配一项系数。落笔前确认中间值的保留位数。',
    note: '原解把最终值写成 677.8 元/m²，按它列出的 560×1.21 复算是 677.60 元/m²。若中间系数保留 1.2067，最后保留两位得 675.75 元/m²。',
  },
  4: {
    cue: '三类费用都按设备费的比例估算。设备费是共同基数，另给的 1000 万元单独加。',
    question: '1000 万元应怎样处理？', options: ['直接加到计算结果中', '加入设备费后再乘三个比例', '乘 10% 后加进去'], correct: 0,
    why: '题干已经把 1000 万元写成单独的投资金额。',
    steps: [
      ['认共同基数', '所有给出的比例都乘设备费 45644.3 万元。算总投资时，设备费自身也要算进去。', '设备费自身在括号里对应 1'],
      ['把比例和调整系数配对', '建筑、安装、其他工程费用分别对应 10%、20%、10%，这三项调整系数都是 1.0。', '设备费乘数＝1 + 1×10% + 1×20% + 1×10% = 1.40'],
      ['再加独立金额', '最后加题目另给的 1000 万元，再按需要保留金额。', '45644.3 × 1.40 + 1000 = 64902.02 万元，课件原解列 64902 万元'],
    ],
    takeaway: '把共同基数、附加比例和独立金额分别圈出来，见到另给一笔金额时确认它是否参与按比例计取。',
  },
  5: {
    cue: '多地采购按供货量加权。先算材料原价和运杂费，再根据题设处理损耗和采保。',
    question: '甲、乙、丙三地采购价应该用什么来加权？', options: ['三地各占 1/3', '供货量占总量的比例', '运输距离占总距离的比例'], correct: 1,
    why: '最后问每吨综合单价，每个来源地承担的权重应是它供了多少吨。',
    steps: [
      ['从数量求权重', '三地分别供 300、300、400 t，总量为 1000 t。后面的采购价、吨运费和装车费使用同一组权重。', '权重分别为 30%、30%、40%。加权材料原价＝3331.00 元/t'],
      ['把各种运输费用换成元/t', '每地先算运距乘吨公里单价，再加权。装车费同样加权，共用的卸车费 6 元/t 加一次。', '运输费 84.89，装卸费 13.95，运杂费 98.84 元/t'],
      ['在规定的基数上计采保费', '题目给运输损耗率为 0。采保费按材料原价＋运杂费＋运输损耗费计取。', '(3331.00 + 98.84 + 0) × 2.5% = 85.75 元/t'],
      ['加回所有费用', '原价、运杂费、损耗费和采保费的单位都已换成元/t，可以直接相加。', '3331.00 + 98.84 + 0 + 85.75 = 3515.59 元/t'],
    ],
    takeaway: '顺序按“权重、原价、运杂、损耗、采保”来。每看到一个百分比，先写清它乘什么。',
  },
  6: {
    cue: '这题有基本预备费和价差预备费两步。先得到静态投资，再分年计算涨价的增量。',
    question: '建设期第一年用什么作为涨价计算的投资额？', options: ['静态投资的 20%', '全部静态投资', '基本预备费的 20%'], correct: 0,
    why: '20%、60%、20% 描述每年的投资分配，各年的价差要在当年的投资额上计算。',
    steps: [
      ['先算基本预备费和静态投资', '把题干四笔基础费用先加起来，乘 5% 得基本预备费，再计入静态投资。先确认工器具及生产家具费采用哪个数字。', '按题干的 1500 万元代入，基本预备费 525 万元，静态投资 11025 万元'],
      ['按年度分配静态投资', '三年各用静态投资乘各自比例，先写好各年的基数，最后再逐年乘涨价因子。', '按题干，三年依次为 2205、6615、2205 万元'],
      ['确定三个涨价年数', '按原解公式，建设前期 1 年、年中投入计 0.5 年，第二和第三年再多 1 年和 2 年。因子减 1 才是上涨金额。', '三年的指数为 1.5、2.5、3.5。每年价差＝当年投资 × [(1.07)^指数 − 1]'],
      ['逐年合计并核对口径', '保留中间精度，三年相加后统一保留两位小数。核对答案时把所采用的基础费用写清。', '按题干算得 2043.80 万元。按课件原解的基数算得 1946.47 万元'],
    ],
    takeaway: '先把“基本预备费率、年上涨率、分年投资比例”各自对应的基数和步骤写清，再代数。',
    note: '课件题干写 1500 万元，原解代入 1000 万元。讲解分别按这两个金额带算。',
  },
  7: {
    cue: '每个费率看起来都在同一道题里，但措施费、规费、税的计费基数各不相同。',
    question: '规费的 40% 应该乘哪笔钱？', options: ['分部分项工程费 20800 万元', '从分部分项工程费中取出的人工费', '加上措施项目费后的金额'], correct: 1,
    why: '题目把 40% 的基数限定为人工费，先按 15% 取出人工费。',
    steps: [
      ['算措施项目费', '两个措施费率的基数相同，可以先合并费率，再乘分部分项工程费。', '20800 × (1.5% + 1%) = 520 万元'],
      ['从原费用里取人工费', '人工费是 20800 的一部分。取出人工费后按 40% 计规费，汇总时人工费已含在 20800 中。', '规费＝20800 × 15% × 40% = 1248 万元'],
      ['先汇税前小计', '分部分项、措施、其他项目、规费相加得税前小计，再算题给的增值税。', '税前 23068 万元，增值税＝23068 × 10% = 2306.8 万元'],
      ['汇总含税工程造价', '税前小计加增值税，题中金额统一为万元。', '23068 + 2306.8 = 25374.8 万元'],
    ],
    takeaway: '每个费率旁边都写上基数。先列税前费用，税放在最后一行。',
  },
  8: {
    cue: '题目给工程量和扩大单价，先逐项算合价，再计费，最后才用总建筑面积折算。',
    question: '5600 m² 在哪一步使用？', options: ['每项工程量都乘 5600', '先除 5600 再算费用', '最终得到概算总价后除以 5600'], correct: 2,
    why: '分项已有自己的工程量，5600 m² 是整栋楼用来求平方米造价的面积。',
    steps: [
      ['逐行算量价', '一行的工程量只乘该行扩大单价。例如土石方工程为 120×980，再把八行都加起来。', '人材机费用 A＝3,043,600 元'],
      ['加入管理费和规费，再算利润', '管理费和规费合计 B 已给。按课件原解，把 A 与 B 合在一起之后乘利润率。', 'B＝672,000 元。利润 C＝(A+B)×7%＝260,092 元'],
      ['在税金行先写下基数', '原解用了 A+B+C，题干括号写的是人材机合计 A。分别用这两个基数乘 3.413%。', '按原解算得税金约 135,690 元。按题干括号算得税金约 103,878.07 元'],
      ['总额和单位造价分别作答', '把各项加起来，最后用概算总价除以 5600 m²。量乘的是元单价，讲解计算按元列示。', '原解给出 4,111,382 元、734.18 元/m²。按题干税基算得约 4,079,570.07 元、728.49 元/m²'],
    ],
    takeaway: '固定顺序“量乘价、加费用、写明税基、总额除面积”。总额与单位造价各写单位。',
    note: '第 9 页是第 8 页的课件原解。原表的税基与第 8 页括号不同，合价表头也照原件保留。',
  },
  10: {
    cue: '题目写“建设期内只计息不支付”。往年未付利息留在期初本息里，当年新借款按课件的年中支用假定计半年。',
    question: '第二年哪些金额需要计息？', options: ['只计当年的 500 万元', '上年底本息计全年，新增 500 万元计半年', '上年底本金和新增 500 万元都计全年'], correct: 1,
    why: '课件配图给的是“上年末累计本息 ＋ 当年借款的一半”。',
    steps: [
      ['先算没有期初余额的第一年', '第一年期初为零，只要对新增借款的一半计息。第一年底把未付利息滚入余额。', '利息 (0 + 600÷2)×10%＝30 万元。年末本息 630 万元'],
      ['带上第一年的本息算第二年', '上年底的 630 万元计全年，新增 500 万元计半年。', '利息 (630 + 500÷2)×10%＝88 万元。年末本息 1218 万元'],
      ['重复同样的步骤并合计', '第三年先带入 1218 万元，加新借款的一半。最后把三年的利息相加。', '第三年 (1218 + 800÷2)×10%＝161.80 万元。合计 279.80 万元'],
    ],
    takeaway: '按年把期初本息、新增借款、本年利息和期末本息分别列出来。上一年的末值搬到下一年的第一列。',
  },
  11: {
    cue: '这类题先判断合同调价条件，再重算单价，最后分开写毛应付款、扣保修金后的实付和末期调差。',
    question: '判断是否超过 15% 应该怎样比较？', options: ['直接看最后一个月少了多少', '比较各月计划时取平均百分比', '用累计减少量除以累计计划量'], correct: 2,
    why: '题目写“最终减少的该分项工程量”，所以看累计数量。',
    steps: [
      ['判断是否触发调价', '计划和实际按四个月分别加总。达到题目的触发条件后，所有实际工程量按新单价归算。', '计划 4300 m³，实际 3200 m³。减少比例 (4300−3200)÷4300≈25.58%＞15%'],
      ['重算全费用单价', '管理费率乘 1.1、利润率乘 1.2。采用递进基数，可以复算出旧单价 26.48 元/m³。沿同一口径重算。', '19.69×(1+20.98%×1.1)×(1+7.5%×1.2)×(1+3.41%)≈27.32 元/m³'],
      ['先核最终应付总额', '示例先将新单价取到分。按 27.32 对每月实际工程量归算，应付毛额依次为 13660、32784、19124、21856 元。', '毛额合计 87424.00 元。扣保修金后合计 84801.28 元'],
      ['再写明已结月份如何调差', '课件只列题干。若前三个月已按旧价签付，第四个月用新价计本月并补前 2400 m³ 的单价差，再扣该期保修金。', '按此结算假设，四期实付依次为 12842.80、30822.72、17979.92、23155.84 元'],
    ],
    takeaway: '先按合同判断是“全部量调价”还是“只调超出量”，再分清最终归算与分月实际签付。',
    note: '课件第 11 页只有题目。这里是按题意带算，末期补差部分明确采用“前三期按旧价结算”的假设。',
  },
};

window.createStudyTutor = ({ main, escape, originalBlocks, showOriginal }) => {
  const progress = new Map();
  let page = 1;
  const originalPage = n => n === 9 ? 8 : n;

  function current() {
    const source = originalPage(page);
    if (!progress.has(source)) progress.set(source, { step: 0, choice: null, opened: new Set() });
    return progress.get(source);
  }

  function render(slideIndex) {
    page = slideIndex + 1;
    const source = originalPage(page);
    const lesson = lessons[source];
    if (!lesson) return '';
    const record = current();
    const [title, explanation, equation] = lesson.steps[record.step];
    const revealed = record.opened.has(record.step);
    const correct = record.choice === lesson.correct;
    const atEnd = record.step === lesson.steps.length - 1;
    return `<section class="tutor-panel" id="math-guide" data-tutor-page="${source}">
      <p class="tutor-cue">${escape(lesson.cue)}</p>
      <details class="tutor-original"><summary>查看课件第 ${source} 页原题</summary><div class="slide-body">${originalBlocks(source - 1)}</div></details>
      <section class="tutor-quiz" aria-label="先判断做题方法"><h2>${escape(lesson.question)}</h2>
        <div class="quiz-options" role="group" aria-label="方法选项">${lesson.options.map((option, index) => `<button class="quiz-option" type="button" data-tutor="choice" data-index="${index}" aria-pressed="${record.choice === index}">${escape(option)}</button>`).join('')}</div>
        ${record.choice === null ? '' : `<p id="tutor-feedback" role="status" class="tutor-feedback ${correct ? 'right' : 'again'}">${escape(correct ? lesson.why : '再看一遍题干，找清要求和计算基数。')}</p>`}</section>
      <section class="tutor-step" aria-label="老师分步讲解">
        <div class="tutor-steps" role="group" aria-label="解题步骤">${lesson.steps.map((step, index) => `<button type="button" data-tutor="step" data-index="${index}" class="secondary" aria-pressed="${record.step === index}">${index + 1}. ${escape(step[0])}</button>`).join('')}</div>
        <h2 id="tutor-step-title" tabindex="-1">${escape(title)}</h2>
        ${revealed ? `<p class="tutor-explanation">${escape(explanation)}</p><p class="tutor-equation">${escape(equation)}</p>` : ''}
        <div class="round-actions">${revealed ? '' : '<button type="button" class="primary" data-tutor="reveal">看老师这一步</button>'}
          ${revealed && !atEnd ? '<button type="button" class="primary" data-tutor="next">下一步</button>' : ''}
          ${revealed && atEnd ? '<button type="button" class="primary" data-tutor="own">回原题独立做</button>' : ''}</div>
      </section>
      ${lesson.note ? `<details class="tutor-note"><summary>课件口径提醒</summary><p>${escape(lesson.note)}</p></details>` : ''}
      ${revealed && atEnd ? `<p class="tutor-transfer"><strong>下次遇到同类题</strong>${escape(lesson.takeaway)}</p>` : ''}
    </section>`;
  }

  main.addEventListener('click', event => {
    const control = event.target.closest('button[data-tutor]');
    const guide = control?.closest('#math-guide');
    if (!guide) return;
    const { tutor: action, index } = control.dataset;
    const record = current();
    if (action === 'own') { showOriginal(originalPage(page) - 1); return; }
    if (action === 'choice') record.choice = Number(index);
    if (action === 'step') record.step = Number(index);
    if (action === 'next') record.step += 1;
    if (action === 'reveal') record.opened.add(record.step);
    const open = [...guide.querySelectorAll('details')].map(detail => detail.open);
    const scroll = window.scrollY;
    guide.outerHTML = render(page - 1);
    const updated = main.querySelector('#math-guide');
    updated.querySelectorAll('details').forEach((detail, i) => { detail.open = !!open[i]; });
    window.scrollTo(0, scroll);
    const focus = updated.querySelector(action === 'choice' ? `[data-tutor="choice"][data-index="${index}"]` : '#tutor-step-title');
    focus?.focus({ preventScroll: true });
    if (action !== 'choice') focus?.scrollIntoView({ block: 'nearest' });
  });

  return { render };
};
