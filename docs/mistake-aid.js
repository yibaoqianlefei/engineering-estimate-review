(() => {
  'use strict';

  const recallPrompts = {
    '建筑工程费': '想象先把楼盖起来。对应哪项费用？',
    '安装工程费': '楼盖好后，要把管线和设备装上去。对应哪项费用？',
    '设备及工器具购置费': '先说「建、安」，再问机器和工器具买进来算哪一项？',
    '生产性项目另含铺底流动资金': '两类投资共有建设投资和建设期利息。项目投产开始运转时，还要预留哪一笔？',
    '单位工程一般不能独立发挥效益': '能单独组织施工，能不能单独发挥效益？这里容易把单位和单项记反。',
    '单项工程能独立发挥生产能力或效益': '先问完工后能不能独立使用、见效益。这个判断词对应单项还是单位？',
    '施工机具使用费': '顺着「人、材、机」念。人干活、料耗用，机械和仪表这格怎么叫？',
    '其他项目费': '默念「分、措、其」。规费和税金之前，第三项是什么？',
    '附属生产单位工人': '施工现场的生产工人之外，还要算哪一类工人的费用？',
    '特殊情况下支付的工资': '记「时件、奖、津、加、特」。最后一个「特」要展开成什么？',
    '采购及保管费': '材料到了仓库，还要有人去采购和保管。这笔费用叫什么？',
    '一个台班按 8 小时': '想象一台机械交一个班。一个台班按几小时？',
    '暂列金额': '想象先在账上留一笔，等以后发生变化时再用。对应「暂列」还是「暂估」？',
    '暂估价': '某项材料或工程的价格还没定，先估一个价格。完整名称是什么？',
    '劳动组织合理，材料和机械使用合理': '工程定额开头有「两个合理」。一个管怎么组织人，另一个管怎么用什么？',
    '完成一定计量单位的合格产品': '问自己「按多大的单位算，产品还得满足什么条件？」',
    '所消耗资源的数量标准': '工程定额最后衡量的是完成产品用了多少资源。原文落在什么标准？',
    '概算定额或概算指标': '「施、预、概、估」走到第三站时，口头补出「概算」的两个叫法。',
    '投资估算指标': '「施预概估」的最后一个「估」，把前面的「投资」和后面的「指标」一起说出来。',
  };

  const examNotes = {
    'production-cash': ['两类总投资先写共同项「建设投资＋建设期利息」，再给生产性项目留一笔启动周转的钱。', '生产性项目多出哪一项？把「铺底」两个字带上。'],
    'fixed-investment': ['把「建投＋期息」画在同一个括号里，给这一整块起名字。', '括号里的两项合起来叫什么？'],
    'cost-scope': ['先画总投资的两条线。固定资产投资接工程造价，流动资产投资接流动资金。', '题中这一侧对应哪条线？'],
    'cost-formation': ['按造价形成先背「分、措、其」，最后接共同的「规、税」。', '把第二个字「措」展开成完整费用名称。'],
    'labor-rate': ['一人、一天、一份所得。前两个词给出人工单价的口径。', '这个工人一天应得的是什么？'],
    'social-insurance': ['把社保记成「养、失、医、生、工」五格，再把公积金和排污费放回规费的另两类。', '「医」对应哪一项保险费？'],
    'equipment-cost': ['设备购置价拆成设备本身的钱和把它运来的一笔钱。', '在设备原价后面补上哪项费用？'],
    'local-equipment': ['先写共同的「国产」和「设备原价」，中间分为「标准」和「非标准」。', '补上与国产标准设备原价并列的那类。'],
    'allowance-name': ['把涨价想成前后价格之差。预备费名里的两种说法就能连起来。', '涨价预备费还有什么名称？'],
    'quota-columns': ['编号、项目、单位之后进入价格栏。总价和人、材、机、管都归到这一栏。', '这个价格栏的完整表头是什么？'],
    'short-cost': ['两条公式并排写。按要素先念「人材机、管利」，按造价形成先念「分措其」，最后都接「规税」。',
      '遮住速记线索，分别说出两条公式的前半段和共同尾巴。'],
    'short-levels': ['抓两道判断。「能独立见效益」找单项，「能独立组织施工」找单位。分部接专业和部位，分项接材料、工艺和设备。',
      '从单项一路说到分项。每层先说怎么认，再说它属于哪层。'],
  };
  const shortAnswerGroups = { 'short-cost': ['c5s1:g0', 'c5s1:g1'], 'short-levels': ['c4s3:g0', 'c4s3:g1'] };

  function memoryAid(entry, section, part) {
    if (!part) return null;
    if (part === 'blue') {
      const lesson = window.BLUE_COACH[section];
      if (!lesson) return null;
      return { method: '先说结论，再用「因为……所以……」连起来。', prompt: lesson.prompt,
        answer: [{ text: lesson.explain }] };
    }
    const index = Number(part.slice(1));
    const group = window.MEMORY_COACH[section]?.groups[index];
    if (!group) return null;
    const checkpoints = window.MEMORY_CHECKPOINTS[entry.id] ?? [];
    const missed = checkpoints.filter(point => entry.missing.includes(point));
    const focus = missed.length ? missed : checkpoints;
    return {
      method: group.method, cues: group.cues,
      prompt: focus.length === 1 ? (recallPrompts[focus[0]] ?? '遮住原文，先试着补出这项，最后用自己的话复述整组。')
        : missed.length ? `试着补回这次漏的 ${missed.length} 项，再从头复述这一组。` : '按上面的线索口述一遍，再看原文确认有无漏项。',
      answer: focus.map(point => ({ text: point })),
    };
  }

  function calculationAid(entry, page) {
    const principle = window.CALC_PRINCIPLES[page];
    const level = window.CALC_QUESTS.find(item => item.page === page);
    if (!principle || !level) return null;
    const traps = [...level.reasoning, level.nextDayReason].filter(reason => reason && entry.missing.includes(reason.prompt));
    return {
      method: principle.idea, cues: principle.steps.map(step => step.name),
      prompt: traps.length ? traps[0].prompt : '先别代数字。能写出这一题的算式顺序，并指出费率或系数乘什么吗？',
      answer: traps.length ? traps.map(reason => ({ title: reason.prompt, text: reason.why }))
        : principle.steps.map(step => ({ title: step.name, text: step.expression })),
    };
  }

  function examAid(entry, section, id) {
    const question = window.PRACTICE_BANK.find(item => item.id === id);
    if (section === 'calc' && question) return calculationAid(entry, question.page);
    const note = examNotes[id];
    if (!note) return null;
    const answer = question?.answer ? [{ text: question.answer }]
      : (shortAnswerGroups[id] ?? []).map(group => ({ text: window.MEMORY_CHECKPOINTS[group].join('、') }));
    return { method: note[0], prompt: note[1], answer };
  }

  window.renderMistakeAid = (entry, escape) => {
    const [first, second, third] = entry.id.split(':');
    const aid = entry.kind === 'memory' ? memoryAid(entry, first, second)
      : entry.kind === 'calculation' ? calculationAid(entry, Number(second)) : examAid(entry, second, third);
    if (!aid) return '';
    return `<details class="mistake-aid">
      <summary>辅助记忆</summary>
      <div class="mistake-aid-body">
        <p>${escape(aid.method)}</p>
        ${aid.cues?.length ? `<ul class="mistake-aid-cues" aria-label="回忆线索">${aid.cues.map(cue => `<li>${escape(cue)}</li>`).join('')}</ul>` : ''}
        <p class="mistake-aid-prompt"><strong>盖住答案试一试</strong><span>${escape(aid.prompt)}</span></p>
        ${aid.answer.length ? `<details class="mistake-aid-reveal"><summary>揭开核对要点</summary><ul>${aid.answer.map(point =>
          `<li>${point.title ? `<strong>${escape(point.title)}</strong>` : ''}${escape(point.text)}</li>`).join('')}</ul></details>` : ''}
      </div>
    </details>`;
  };
})();
