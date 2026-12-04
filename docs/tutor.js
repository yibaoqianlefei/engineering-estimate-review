'use strict';

const lessons = {
  1: {
    cue: '题目给了两期生产能力、生产能力指数和价格指数。先算规模变化，再把投资换算到目标年份。',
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
    steps: [
      ['找出原指标和替换项', '378 是旧楼的单位人材机费用。39 是已经含在其中的旧基础费用，51 是新基础费用，三项的单位相同。', '原指标 378，扣 39，补 51（元/m²）'],
      ['在同一单位上换基础', '先从原指标扣掉旧基础，再补入新基础，其他部分继续保留。', '378 − 39 + 51 = 390 元/m²'],
      ['乘拟建项目规模', '单位指标已经调整好，再乘新楼面积 3000 m²。题目这里问的是人材机费用。', '390 × 3000 = 1,170,000 元'],
    ],
    takeaway: '遇到“只换部分结构”，先在同一单位上减旧加新，再按新工程量放大。',
  },
  3: {
    cue: '题目按人工费、材料费等给了五组比重和差异系数。每一组先配对相乘。',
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
    steps: [
      ['认共同基数', '所有给出的比例都乘设备费 45644.3 万元。算总投资时，设备费自身也要算进去。', '设备费自身在括号里对应 1'],
      ['把比例和调整系数配对', '建筑、安装、其他工程费用分别对应 10%、20%、10%，这三项调整系数都是 1.0。', '设备费乘数＝1 + 1×10% + 1×20% + 1×10% = 1.40'],
      ['再加独立金额', '最后加题目另给的 1000 万元，再按需要保留金额。', '45644.3 × 1.40 + 1000 = 64902.02 万元，课件原解列 64902 万元'],
    ],
    takeaway: '把共同基数、附加比例和独立金额分别圈出来，见到另给一笔金额时确认它是否参与按比例计取。',
  },
  5: {
    cue: '多地采购按供货量加权。先算材料原价和运杂费，再根据题设处理损耗和采保。',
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
    steps: [
      ['先算没有期初余额的第一年', '第一年期初为零，只要对新增借款的一半计息。第一年底把未付利息滚入余额。', '利息 (0 + 600÷2)×10%＝30 万元。年末本息 630 万元'],
      ['带上第一年的本息算第二年', '上年底的 630 万元计全年，新增 500 万元计半年。', '利息 (630 + 500÷2)×10%＝88 万元。年末本息 1218 万元'],
      ['重复同样的步骤并合计', '第三年先带入 1218 万元，加新借款的一半。最后把三年的利息相加。', '第三年 (1218 + 800÷2)×10%＝161.80 万元。合计 279.80 万元'],
    ],
    takeaway: '按年把期初本息、新增借款、本年利息和期末本息分别列出来。上一年的末值搬到下一年的第一列。',
  },
  11: {
    cue: '这类题先判断合同调价条件，再重算单价，最后分开写毛应付款、扣保修金后的实付和末期调差。',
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

const drill = (prompt, hint, parts, answer, unit, demo = '') => ({ prompt, hint, parts, answer, unit, demo });
const drills = {
  1: [
    drill('先求拟建产能是已建产能的多少倍。', '把已建的产能当成 1 份，用拟建的 45 万吨除以已建的 30 万吨。0.81 留到后面，把这个比值变成规模因素。', ['45', '÷', '30'], '1.5', '倍', '45 ÷ 30 = 1.5。规模因素要对这个比值取 0.81 次方。'),
    drill('按课件原解，价格乘数要连续乘多少年？', '从已建项目的 2004 年算到拟建项目的 2014 年，数中间相隔几年。', ['2014', '−', '2004'], '10', '年', '2014 − 2004 = 10，所以价格因素是 1.20 的 10 次方。'),
    drill('求拟建项目的静态投资，保留两位小数。', '从已知的老项目投资出发。先乘规模因素，再乘价格因素。两段幂各自使用计算器的乘方键。', ['28000', '× (1.5)^0.81', '× (1.20)^10'], '240771.13', '万元'),
  ],
  2: [
    drill('先算每平方米里，保留下来的其他结构值多少钱。', '378 元/m² 是旧楼的整个指标，含旧基础 39。先把旧基础从 378 里拆出去，51 元/m² 的新基础下一步才装进去。', ['378', '−', '39'], '339', '元/m²', '378 − 39 = 339。339 是除基础以外要保留的部分。'),
    drill('给留下的 339 元/m² 装上新基础。新指标是多少？', '两部分都按每平方米计价，可以加在一起。现在该用新基础的 51 元/m²。', ['339', '+', '51'], '390', '元/m²'),
    drill('把每平方米的 390 元换成整栋新楼的人材机费用。', '用新楼的 3000 m²。每一平方米 390 元，整栋有 3000 个平方米。算式里 m² 会约掉，留下元。', ['390', '×', '3000'], '1170000', '元'),
  ],
  3: [
    drill('先只看人工费。人工的比重乘人工的差异系数，贡献多少？填小数。', '把原造价想成 1 份，其中人工占 18%。调整后只是人工这一份变成原来的 1.91 倍。', ['18%', '×', '1.91'], '0.3438', '无量纲', '18% = 0.18，0.18 × 1.91 = 0.3438。其他四项同样配对。'),
    drill('将五项调整后的贡献相加，合成系数是多少？保留四位。', '五项各自乘自己的比重，再相加。可以先分开算每一项再核对总和。', ['0.3438', '+ 0.5665', '+ 0.1074', '+ 0.0306', '+ 0.1584'], '1.2067', '无量纲'),
    drill('和原解一样先把系数取到两位，再求拟建工程每平方米的造价。', '1.2067 取两位是 1.21。把它乘老工程每平方米的 560 元。也可以把 1.21 拆成 1 和 0.21。', ['560', '×', '1.21'], '677.60', '元/m²'),
  ],
  4: [
    drill('先只算建筑工程费，保留两位。', '题目用设备费作共同基数。建筑工程费的调整系数是 1.0，费率仍是 10%。', ['45644.3', '× (10% × 1.0)'], '4564.43', '万元', '45644.3 × 0.10 × 1.0 = 4564.43 万元。其他按比例计取的费用也各自这样算。'),
    drill('把设备费本身和三项按比例估算的费用合起来，是设备费的多少倍？', '设备费本身是 1 倍。三个比例取的是同一笔设备费，据此加上建筑、安装和其他工程费三个比例。', ['1', '+ 10%', '+ 20%', '+ 10%'], '1.4', '倍'),
    drill('求包含独立的 1000 万元在内的总投资，保留两位。', '先乘 1.40 算完设备费和三项比例费用。题面另给的 1000 万元直接加在乘积后面。', ['45644.3', '× 1.40', '+ 1000'], '64902.02|64902', '万元'),
  ],
  5: [
    drill('用三地供货量作权重，算加权材料原价。', '一共 1000 t，甲乙各供 300 t，丙供 400 t。把一吨想成从三地分别取 0.3、0.3、0.4 吨，分别算钱再加起来。', ['3320 × 30%', '+ 3330 × 30%', '+ 3340 × 40%'], '3331', '元/t'),
    drill('从原表得吨运费 84.89 和吨装卸费 13.95，每吨运杂费是多少？', '甲地每吨运费是 60×1.6＝96，乙地是 45×1.5＝67.5，丙地是 56×1.6＝89.6，再按供货量加权。装车费同样加权，卸车费 6 元/t 最后加一次。', ['84.89', '+', '13.95'], '98.84', '元/t', '84.89 + 13.95 = 98.84。加权运费 96×30%＋67.5×30%＋89.6×40%＝84.89；装卸费 8.5×30%＋8×30%＋7.5×40%＋6＝13.95。'),
    drill('算每吨的采购保管费，保留两位。', '从已经算出来的 3331 元/t 和 98.84 元/t 出发，再加运输损耗 0。括号里的合计才是 2.5% 的基数。', ['(3331 + 98.84 + 0)', '×', '2.5%'], '85.75', '元/t'),
    drill('把每吨的四笔钱合起来，得材料单价。', '空格依次放原价、运杂费、运输损耗、采保费。各项都已经是元/t，可以相加。', ['3331', '+ 98.84', '+ 0', '+ 85.75'], '3515.59', '元/t'),
  ],
  6: [
    drill('按题干的 1500 万元算。四笔基础费用合计 10500 万元，加入基本预备费后是多少？', '基本预备费是 10500 的 5%。静态投资需要同时包含 10500 的原费用和这笔预备费。', ['10500', '+', '10500 × 5%'], '11025', '万元'),
    drill('第二年安排了 60%，这一年投入的静态投资是多少？', '把 11025 想成整块资金，按 20%、60%、20% 分成三块。题目问第二块。', ['11025', '×', '60%'], '6615', '万元'),
    drill('按原解的时间口径，第二年对应多少年的涨价？', '在第一年先算建设前期 1 年、年中投入 0.5 年。到第二年的同一时点，还要再走 1 年。', ['1', '+ 0.5', '+ 1'], '2.5', '年', '1 + 0.5 + 1 = 2.5 年。第一、第二、第三年分别是 1.5、2.5、3.5 年。'),
    drill('三年价差相加，按题干口径求建设期价差预备费。', '逐年用「当年投资 × (涨价倍数 − 1)」。减 1 把原投资额扣掉，留下涨出来的部分，最后加总。', ['2205 × (1.07^1.5 − 1)', '+ 6615 × (1.07^2.5 − 1)', '+ 2205 × (1.07^3.5 − 1)'], '2043.80', '万元', '三个乘积约为 235.5306、1219.1033、589.1635 万元。合计后保留两位为 2043.80 万元。'),
  ],
  7: [
    drill('两个措施项目都从 20800 万元计取，合起来是多少？', '安全文明和其他措施的费率是 1.5% 与 1%，两笔取自同一个 20800，可以把费率放进一个括号。', ['20800', '×', '(1.5% + 1%)'], '520', '万元'),
    drill('先取出人工费，再算规费。规费是多少？', '20800 中的 15% 才是人工费。把它乘 40%，相当于从整体里取出一块，再从这块计费。', ['20800', '× 15%', '× 40%'], '1248', '万元'),
    drill('先拼出税前小计，再算本题增值税。', '按分部分项、措施、其他、规费列四笔税前费用。人工费已经含在 20800 里。四笔合计后才乘 10%。', ['(20800 + 520', '+ 500 + 1248)', '× 10%'], '2306.8', '万元', '税前小计 20800 + 520 + 500 + 1248 = 23068 万元。23068 × 10% = 2306.8 万元。'),
    drill('加上刚算出来的增值税，得到含税工程造价。', '题目问所有费用多少钱，税前的 23068 万元要加上算出的 2306.8 万元税金。', ['23068', '+', '2306.8'], '25374.8', '万元'),
  ],
  8: [
    drill('先做表格第一行。土石方工程这一行值多少钱？', '把该行给的工程量 120 和本行给的扩大单价 980 配对。每行都这样算，最后才能相加。', ['120', '×', '980'], '117600', '元', '120 × 980 = 117600。其余七行的金额是 400000、1020000、924000、44000、162000、180000、196000 元，八行共 3043600 元。'),
    drill('按课件利润口径，算管理费和规费并入后计取的利润。', '表中八行合计 A 为 3043600 元，题干给管理费和规费 B 为 672000 元。把 A 与 B 加起来才能乘 7%。', ['(3043600 + 672000)', '×', '7%'], '260092', '元'),
    drill('按第 8 页题干括号的税基先练一遍，税金是多少？保留两位。', '题干括号指定用人材机合计 A。拿八行计算出的 3043600 元乘 3.413%。', ['3043600', '×', '3.413%'], '103878.07', '元', '3043600 × 0.03413 = 103878.068 元，保留两位为 103878.07 元。课件第 9 页原解采用 A+B+C，税金会不同。'),
    drill('沿用题干税基算出的总价 4079570.07 元，折算平方米造价。', '总价是四笔费用合起来的整栋楼成本。现在要折到每平方米，把钱平均分给 5600 m²。', ['4079570.07', '÷', '5600'], '728.49', '元/m²', '3043600＋672000＋260092＋103878.07＝4079570.07 元。总价 ÷ 5600 ≈ 728.49 元/m²。'),
  ],
  10: [
    drill('第一年期初余额是 0，先算第一年利息。', '课件假定当年款项平均在年中借入，600 万元在这一年只按半年计息。10% 是一年的利率。', ['(600 ÷ 2)', '×', '10%'], '30', '万元'),
    drill('第一年末 630 万元没有还。第二年利息是多少？', '630 已在年初欠着，要计全年。新借的 500 到年末已经全到账，但当年的计息部分仍是 500÷2。', ['(630 + 500 ÷ 2)', '×', '10%'], '88', '万元'),
    drill('把第二年末本息带入第三年，算出三年利息合计。', '第二年末本息是 630＋500＋88＝1218。第三年新增 800 按半年入计息基数。最后只加每一年的新增利息。', ['30 + 88', '+ (1218 + 800 ÷ 2)', '× 10%'], '279.80', '万元'),
  ],
  11: [
    drill('求四个月累计减少的百分数，保留两位，填百分号前的数字。', '先把表中的计划和实际工程量各自加总。减少量 1100 除以原计划 4300，得到约 0.2558。换成百分数时，小数乘 100 后再加百分号。', ['(4300 − 3200)', '÷', '4300', '× 100'], '25.58', '%'),
    drill('调价触发后，按递进基数重算单价，保留两位。', '管理费率与 1.1 配对，利润率与 1.2 配对。每一层的「1＋费率」保留上一步金额，再加本层金额。', ['19.69', '× (1 + 20.98% × 1.1)', '× (1 + 7.5% × 1.2)', '× (1 + 3.41%)'], '27.32', '元/m³'),
    drill('按 27.32 元/m³ 归算全部 3200 m³，未扣保修金的合计是多少？', '合同写的是该分项的全部实际工程量用新价。先算四月合计的应付款，再考虑扣 3%。', ['3200', '×', '27.32'], '87424', '元'),
    drill('假设前三月已按旧价支付，第四月实付多少？保留两位。', '第四月本月量 800 按新价。前三月共 2400，只补新旧单价差。两笔先合计，再用 97% 得实付。', ['(800 × 27.32', '+ 2400 × (27.32 − 26.48))', '× 97%'], '23155.84', '元', '本月工程量值 21856 元，前三月补差 2016 元，应付 23872 元。23872 × 97% = 23155.84 元。'),
  ],
};

function calculateStudyExpression(text) {
  const expression = text.normalize('NFKC').replace(/\s/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  const tokens = expression.match(/\d+\.?\d*|\.\d+|[()+*/^%\-]/g) ?? [];
  if (!tokens.length || tokens.join('') !== expression) throw new Error('Invalid expression');
  let position = 0;
  function take(token) {
    if (tokens[position] !== token) return false;
    position += 1;
    return true;
  }
  function atom() {
    let value;
    if (take('(')) {
      value = sum();
      if (!take(')')) throw new Error('Missing closing parenthesis');
    } else {
      value = Number(tokens[position++]);
      if (!Number.isFinite(value)) throw new Error('Missing number');
    }
    if (take('%')) value /= 100;
    return value;
  }
  function signed() {
    if (take('+')) return signed();
    if (take('-')) return -signed();
    const value = atom();
    return take('^') ? value ** signed() : value;
  }
  function product() {
    let value = signed();
    while (tokens[position] === '*' || tokens[position] === '/') {
      const operator = tokens[position++];
      const right = signed();
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }
  function sum() {
    let value = product();
    while (tokens[position] === '+' || tokens[position] === '-') {
      const operator = tokens[position++];
      const right = product();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }
  const value = sum();
  if (position !== tokens.length || !Number.isFinite(value)) throw new Error('Invalid result');
  return String(Number(value.toPrecision(13)));
}

window.createStudyTutor = ({ main, escape, originalBlocks, showOriginal, sound }) => {
  const key = 'engineering-cost-tutor-v1';
  const progress = window.StudyProfiles.get(key) ?? {};
  const numberValue = window.parseStudyNumber;
  const bear = window.StudyProfiles.name === '马韶涵';
  const pet = bear ? '小熊' : '小兔';
  let page = 1;
  let feedback = null;
  const sourcePage = n => n === 9 ? 8 : n;
  const newStep = () => ({ built: 0, value: '', hint: false, demo: false, done: false });
  const recordFor = source => progress[source] ??= { index: 0, steps: {} };
  const stepFor = record => record.steps[record.index] ??= newStep();
  const save = () => { try { window.StudyProfiles.set(key, progress); } catch { /* The current session remains usable. */ } };
  const followups = window.createCalcFollowups({
    main, escape, save, sound, draft: () => recordFor(2).followup ??= { values: {}, checked: false },
  });

  function render(slideIndex) {
    const nextPage = slideIndex + 1;
    if (nextPage !== page) feedback = null;
    page = nextPage;
    const source = sourcePage(page);
    const lesson = lessons[source];
    const record = recordFor(source);
    const step = stepFor(record);
    const exercise = drills[source][record.index];
    const [title, explanation, equation] = lesson.steps[record.index];
    const size = exercise.parts.length;
    const assembled = step.built === size;
    const finished = drills[source].every((_, index) => record.steps[index]?.done);
    const independent = Object.values(record.steps).filter(item => item.done && !item.hint && !item.demo).length;
    const order = Array.from({ length: size }, (_, index) => (size - index) % size);
    if (size > 1) order.push(order.shift());

    return `<section class="tutor-panel" id="math-guide" data-tutor-page="${source}">
      <details class="tutor-original" data-guide-details="original"><summary>查看课件第 ${source} 页原题</summary><div class="slide-body">${originalBlocks(source - 1)}</div></details>
      <p class="tutor-cue">${escape(lesson.cue)}</p>
      <div class="tutor-steps" role="group" aria-label="解题步骤">${lesson.steps.map(([label], index) => `<button type="button" data-tutor="step" data-index="${index}" class="secondary" aria-pressed="${record.index === index}">${record.steps[index]?.done ? '<span class="tutor-tick" aria-label="已带练">✓</span> ' : ''}${escape(label)}</button>`).join('')}</div>
      <section class="tutor-step" aria-labelledby="tutor-step-title">
        <div class="tutor-step-head"><div><p class="tutor-count">第 ${record.index + 1} / ${lesson.steps.length} 步</p>
        <h2 id="tutor-step-title" tabindex="-1">${escape(title)}</h2></div><img class="tutor-pet${feedback?.kind === 'right' ? ' cheering' : ''}" alt="${pet}陪练" src="assets/buddy-${bear ? 'bear' : 'rabbit'}.png" width="64" height="64"></div>
        <p id="tutor-task" class="tutor-task">${escape(exercise.prompt)}</p>
        <button type="button" class="secondary quiet tutor-step-principle" data-action="math-principles" data-formula-step="${record.index}">这一步为什么这么算</button>
        <div class="tutor-board" aria-label="已拼出的算式">${exercise.parts.map((part, index) => index < step.built
          ? `<span class="tutor-piece placed">${escape(part)}</span>`
          : `<span class="tutor-piece empty${index === step.built ? ' current' : ''}" aria-label="${index === step.built ? '当前算式空位' : '算式空位'}">···</span>`).join('')}</div>
        ${assembled ? '' : `<p class="tutor-instruction">按计算顺序点下面的算式卡。</p><div class="tutor-pieces" aria-label="可选算式卡">${order.map(index => `<button type="button" class="tutor-piece" data-tutor="place" data-index="${index}" ${index < step.built ? 'disabled' : ''}>${escape(exercise.parts[index])}</button>`).join('')}</div>`}
        ${assembled && !step.done ? `<form class="tutor-number-form"><label for="tutor-result">算出结果${exercise.unit === '无量纲' ? '' : `（${escape(exercise.unit)}）`}</label><div><input id="tutor-result" class="number-answer" inputmode="decimal" maxlength="32" autocomplete="off" value="${escape(step.value)}" placeholder="输入你算出的数"><button class="primary" type="submit">核对这一步</button></div></form>
          <details class="tutor-calculator" data-guide-details="calculator"><summary>打开草稿计算器</summary><form class="tutor-calculator-form"><label for="tutor-calc-input">照着上面的卡片输入算式（×、÷、%、^ 乘方）</label><div><input id="tutor-calc-input" maxlength="160" spellcheck="false" autocomplete="off" value="${escape(step.calculation ?? '')}" placeholder="例如 (2 + 3) × 10%"><button type="submit" class="secondary">计算</button></div><output for="tutor-calc-input" role="status">${escape(step.calculated ?? '')}</output></form></details>` : ''}
        <div class="tutor-status${feedback ? ` ${feedback.kind}` : ''}" id="tutor-feedback" role="status" tabindex="-1">${feedback ? escape(feedback.text) : ''}</div>
        ${step.hint && !step.demo && !step.done ? `<p class="tutor-hint">${escape(exercise.hint)}</p>` : ''}
        ${step.demo || step.done ? `<div class="tutor-worked"><strong>${step.demo ? '老师示范' : '这一步为什么这样做'}</strong><p class="tutor-explanation">${escape(exercise.hint)}</p><p class="tutor-equation">${escape(exercise.demo || equation)}</p>
          ${exercise.demo && record.index === lesson.steps.length - 1 ? `<p class="tutor-explanation">${escape(explanation)}</p>` : ''}</div>` : ''}
        <div class="round-actions">${step.done ? (record.index + 1 < lesson.steps.length ? '<button type="button" class="primary" data-tutor="next">过下一步</button>' : '')
          : `${!step.hint && !step.demo ? '<button type="button" class="secondary" data-tutor="hint">给个提示</button>' : ''}
            ${step.hint && !step.demo && !assembled ? '<button type="button" class="secondary" data-tutor="help">帮我放一张卡</button>' : ''}
            ${step.demo ? '<button type="button" class="primary" data-tutor="imitated">我跟算了一遍</button>' : '<button type="button" class="secondary" data-tutor="show">看老师示范</button>'}`}
          ${step.built || step.hint || step.demo || step.done ? '<button type="button" class="secondary quiet" data-tutor="retry">重做这一步</button>' : ''}</div>
      </section>
      ${finished ? `<div class="tutor-finish"><strong>完成带练 · ${independent} / ${lesson.steps.length} 步独立做出</strong><p class="tutor-transfer">${escape(lesson.takeaway)}</p><div class="round-actions"><button type="button" class="primary" data-tutor="own">回原题独立做</button>${source === 2 ? '<button type="button" class="secondary" data-action="math-followup">继续做含税造价续问</button>' : ''}</div></div>` : ''}
      ${lesson.note ? `<details class="tutor-note" data-guide-details="note"><summary>课件口径提醒</summary><p>${escape(lesson.note)}</p></details>` : ''}
    </section>`;
  }

  function update(guide, focus) {
    const open = [...guide.querySelectorAll('[data-guide-details][open]')].map(detail => detail.dataset.guideDetails);
    const scroll = window.scrollY;
    guide.outerHTML = render(page - 1);
    const updated = main.querySelector('#math-guide');
    for (const name of open) {
      const details = updated.querySelector(`[data-guide-details="${name}"]`);
      if (details) details.open = true;
    }
    window.scrollTo(0, scroll);
    const target = updated.querySelector(focus) ?? updated.querySelector('#tutor-step-title');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest' });
  }

  main.addEventListener('click', event => {
    const control = event.target.closest('button[data-tutor]');
    const guide = control?.closest('#math-guide');
    if (!guide) return;
    const { tutor: action, index } = control.dataset;
    const source = sourcePage(page);
    const record = recordFor(source);
    const step = stepFor(record);
    const exercise = drills[source][record.index];
    if (action === 'own') { showOriginal(source - 1); return; }

    let focus = '#tutor-step-title';
    feedback = null;
    if (action === 'step') record.index = Number(index);
    if (action === 'next') { record.index += 1; sound('page'); }
    if (action === 'retry') record.steps[record.index] = newStep();
    if (action === 'hint') {
      step.hint = true;
      feedback = { kind: 'help', text: '先看这一条线索，再继续试。' };
      focus = '#tutor-feedback';
    }
    if (action === 'place' || action === 'help') {
      if (action === 'help' || Number(index) === step.built) {
        step.built += 1;
        feedback = { kind: 'help', text: step.built === exercise.parts.length ? '算式拼好了。用计算器或在纸上算出结果。' : '这一张放对了，接着拼。' };
        focus = step.built === exercise.parts.length ? '#tutor-result' : '#tutor-feedback';
      } else {
        feedback = { kind: 'again', text: '这张暂时还用不上。看一下线索，再选当前空位。' };
        step.hint = true;
        focus = `[data-tutor="place"][data-index="${index}"]`;
      }
    }
    if (action === 'show') {
      step.demo = true;
      step.built = exercise.parts.length;
      feedback = { kind: 'help', text: '跟着老师核对一遍，等会儿可以自己重做。' };
      focus = '#tutor-feedback';
    }
    if (action === 'imitated') {
      step.done = true;
      sound('success');
      feedback = { kind: 'right', text: '这一步跟算完成。' };
      focus = '#tutor-feedback';
    }
    save();
    update(guide, focus);
  });

  main.addEventListener('input', event => {
    if (event.target.id === 'tutor-result') stepFor(recordFor(sourcePage(page))).value = event.target.value;
    if (event.target.id === 'tutor-calc-input') stepFor(recordFor(sourcePage(page))).calculation = event.target.value;
  });

  main.addEventListener('submit', event => {
    if (event.target.matches('.tutor-calculator-form')) {
      event.preventDefault();
      const step = stepFor(recordFor(sourcePage(page)));
      try { step.calculated = `计算器结果 ${calculateStudyExpression(step.calculation ?? '')}`; }
      catch { step.calculated = '请检查括号、运算符和数字。'; }
      event.target.querySelector('output').value = step.calculated;
      return;
    }
    const guide = event.target.closest('.tutor-number-form')?.closest('#math-guide');
    if (!guide) return;
    event.preventDefault();
    const source = sourcePage(page);
    const record = recordFor(source);
    const step = stepFor(record);
    const exercise = drills[source][record.index];
    const actual = numberValue(step.value.replace(/[%％]\s*$/, ''));
    if (Number.isFinite(actual) && exercise.answer.split('|').some(value => Math.abs(actual - numberValue(value)) < 0.000001)) {
      step.done = true;
      sound('success');
      feedback = { kind: 'right', text: '结果正确。这一步过了。' };
    } else {
      feedback = { kind: 'again', text: Number.isFinite(actual) ? '算式已经拼对。再检查括号、百分数和题目要求的保留位数。' : '请先填一个计算结果。' };
    }
    save();
    update(guide, step.done ? '#tutor-feedback' : '#tutor-result');
  });

  return { render, renderFollowup: followups.render };
};
