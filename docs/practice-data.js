(() => {
  'use strict';

  const word = window.WORD_REVIEW.chapters.flatMap(chapter => chapter.sections);
  const sections = new Map(word.map(section => [section.id, section]));
  const paragraphs = new Map(word.flatMap(section => section.blocks
    .filter(block => block.kind === 'paragraph')
    .map(block => [block.sourceIndex, { section: section.id, runs: block.runs }])));
  const plain = runs => runs.map(([text]) => text).join('');
  const clean = text => text.trim().replace(/^·\s*/, '');
  const memory = word.flatMap(section => section.blocks.flatMap(block => {
    if (block.kind === 'table') return block.rows.flatMap(row => row.flatMap(cell => cell.paragraphs));
    if (block.kind === 'paragraph') return [block.runs];
    return [];
  })).map(runs => plain(runs.filter(([, blue]) => !blue)));

  function line(index, blue = false) {
    const { section, runs } = paragraphs.get(index);
    const text = clean(plain(runs.filter(([, isBlue]) => isBlue === blue)));
    if (!text) throw new Error(`Missing source for practice paragraph ${index}`);
    return { section, text };
  }

  function blank(id, title, index, answer, distractors) {
    const { section, text } = line(index);
    const start = text.indexOf(answer);
    if (start === -1 || distractors.some(option => !memory.some(line => line.includes(option)))) {
      throw new Error(`Practice phrase absent from the Word source: ${id}`);
    }
    return { id, kind: 'blank', title, section, before: text.slice(0, start), after: text.slice(start + answer.length),
      answer, options: [answer, ...distractors] };
  }

  function order(id, title, index) {
    const { section, text } = line(index);
    return { id, kind: 'order', title, section, items: text.replace(/。$/, '').split('→').map(item => item.trim()) };
  }

  function pair(id, title, section, entries, blue = false) {
    return { id, kind: 'match', title, section, entries, blue };
  }

  function splitLine(index, separator = '：', blue = false) {
    const { text } = line(index, blue);
    const position = text.indexOf(separator);
    if (position < 1) throw new Error(`Practice pair delimiter not present in paragraph ${index}`);
    return [text.slice(0, position), text.slice(position + separator.length)];
  }

  function stageFiles(rows) {
    const table = sections.get('c2s2').blocks.find(block => block.kind === 'table');
    return rows.map(index => table.rows[index].map(cell => cell.paragraphs.map(plain).join(' ')));
  }

  function slideText(blocks) {
    return blocks.flatMap(block => {
      if (block.kind === 'table') return block.rows.flatMap(row => row.flatMap(cell => cell.text.map(plain)));
      return block.text ? [plain(block.text)] : [];
    }).join('\n');
  }

  function numeric(id, title, page, answerPage, fields) {
    const source = window.CALC_SLIDES[answerPage - 1];
    const contents = slideText([...source.blocks, ...source.answer]);
    const checks = fields.map(([label, expression]) => {
      const match = contents.match(expression);
      if (!match) throw new Error(`Practice number absent from the PowerPoint source: ${id}`);
      return { label, answer: match[1] };
    });
    return { id, kind: 'numeric', title, page, answerPage, checks };
  }

  window.parseStudyNumber = value => {
    const text = (value ?? '').normalize('NFKC').trim();
    return /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(text) ? Number(text.replaceAll(',', '')) : NaN;
  };

  const unitLevels = indices => indices.map(index => splitLine(index));
  const sectionTitles = ['c3s1', 'c3s2', 'c3s3', 'c3s4'];

  window.PRACTICE_BANK = [
    order('build-steps', '工程项目建设程序', 28),
    order('price-steps', '工程计价顺序', 53),
    order('finish-steps', '从建设实施到后评价', 30),
    blank('production-cash', '生产性建设项目总投资', 10, '铺底流动资金', ['流动资金', '建设期利息', '预备费']),
    blank('fixed-investment', '建设投资与建设期利息', 12, '固定资产投资', ['流动资产投资', '建设项目总投资', '工程造价']),
    blank('cost-scope', '工程造价的构成', 15, '工程造价', ['流动资金', '预备费', '建设投资']),
    blank('cost-formation', '按工程造价形成划分', 71, '措施项目费', ['人工费', '施工机具使用费', '企业管理费']),
    blank('other-project-cost', '按工程造价形成划分', 71, '其他项目费', ['利润', '施工机具使用费', '企业管理费']),
    blank('labor-rate', '人工单价', 80, '劳动报酬', ['工资总额', '津贴补贴', '奖金']),
    blank('social-insurance', '社会保险费包含哪些费用', 101, '医疗保险费', ['住房公积金', '工程排污费', '津贴补贴']),
    blank('equipment-cost', '设备购置费的构成', 126, '设备运杂费', ['运输损耗费', '材料原价', '施工机具使用费']),
    blank('equipment-shipping', '设备运杂费的计算', 128, '设备原价', ['设备购置费', '进口设备原价', '国产非标准设备原价']),
    blank('local-equipment', '国产设备原价分类', 130, '国产非标准设备原价', ['进口设备原价', '设备运杂费', '材料原价']),
    blank('other-cost-categories', '工程建设其他费用的分类', 145, '未来企业生产', ['项目建设', '土地使用', '建设实施']),
    blank('reserve-part', '预备费的组成', 171, '涨价预备费', ['设备购置费', '工程建设其他费用', '建设期利息']),
    blank('allowance-name', '涨价预备费的另一个名称', 179, '价差预备费', ['基本预备费', '建设期利息', '建设投资']),
    blank('quota-definition', '工程定额的概念', 174, '数量标准', ['计量单位', '固定资产投资', '设备原价']),
    blank('quota-columns', '预算定额表头', 176, '预算基价', ['施工图预算', '设计概算', '投资估算']),
    pair('early-stage-files', '建设前期的阶段与计价文件', 'c2s2', stageFiles([1, 2, 3])),
    pair('late-stage-files', '施工准备到竣工的阶段与计价文件', 'c2s2', stageFiles([4, 5, 6])),
    pair('unit-levels', '建设项目、单项工程、单位工程', 'c4s4', unitLevels([61, 62, 63])),
    pair('division-levels', '单位工程、分部工程、分项工程', 'c4s4', unitLevels([63, 64, 65])),
    pair('cost-classification', '建筑安装工程费的两种划分', 'c5s1', [[68, 69], [70, 71]].map(([left, right]) => [line(left).text, line(right).text])),
    pair('import-delivery', '进口设备的交货类别', 'c6s4', [[133, '内陆交货类'], [134, '目的地交货类'], [135, '装运港交货类']].map(([index, heading]) => {
      const { text } = line(index);
      if (!text.includes(heading)) throw new Error(`Delivery term absent from paragraph ${index}`);
      return [heading, text.match(/（([^（）]+)）$/)[1]];
    })),
    numeric('steel-unit-price', '螺纹钢材料单价', 5, 5, [['材料单价（元/t）', /材料单价为\s*([\d.]+)\s*元/]]),
    numeric('office-estimate', '办公楼工程造价', 7, 7, [['工程造价（万元）', /工程造价[^\n]*=\s*([\d.]+)万元/]]),
    numeric('classroom-area-price', '教学楼设计概算', 8, 9, [['概算造价', /\n(4,111,382)\s*\n/], ['平方米造价', /\n(734\.18)\s*(?:\n|$)/]]),
    pair('blue-pricing-types', '看看计价特点分别体现在哪里', 'c3s1', [36, 38, 40, 42].map((index, i) => [plain(sections.get(sectionTitles[i]).heading).slice(3), line(index, true).text]), true),
    pair('blue-campus', '把大学校区里的例子放回对应层次', 'c4s1', [46, 47, 48, 49, 50].map(index => splitLine(index, '：', true)), true),
    pair('blue-materials', '材料费的名称与蓝字说明', 'c5s3', [84, 85, 86].map(index => [line(index).text.replace(/：$/, ''), line(index, true).text]), true),
    pair('blue-land', '对照两种土地使用方式', 'c7s2', [147, 148].map(index => {
      const [heading, description] = splitLine(index, '——', true);
      return [heading.replace(/^\d+\.\s*/, ''), description];
    }), true),
  ];
})();
