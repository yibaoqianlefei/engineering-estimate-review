'use strict';

let originalTeacherExercises;

async function loadTeacherOriginals() {
  const response = await fetch('materials/teacher-exercises.json', {cache:'no-store'});
  if (!response.ok) throw new Error('无法读取教师习题原文。');
  originalTeacherExercises = (await response.json()).items;
}

function originalText(runs) {
  return runs.map(run => {
    const text = escape(run.text);
    if (run.position === 'sup') return '<sup>' + text + '</sup>';
    if (run.position === 'sub') return '<sub>' + text + '</sub>';
    return text;
  }).join('');
}

function renderOriginalBlocks(blocks) {
  return blocks.map(block => {
    if (block.type === 'text') return '<p class="original-paragraph">' + originalText(block.runs) + '</p>';
    if (block.type === 'image') return '<img class="original-formula" src="' + escape(block.url) + '" alt="PPT 原公式">';
    const rows = block.rows.map((row, index) => {
      const tag = index === 0 ? 'th' : 'td';
      return '<tr>' + row.map(cell => '<' + tag + (index === 0 ? ' scope="col"' : '') + ' colspan="' +
        cell.colspan + '" rowspan="' + cell.rowspan + '">' + cell.paragraphs.map(paragraph =>
        '<p class="original-paragraph">' + originalText(paragraph.runs) + '</p>'
      ).join('') + '</' + tag + '>').join('') + '</tr>';
    });
    return '<div class="table-wrap original-table" role="region" aria-label="PPT 原表，可横向滚动" tabindex="0"><table class="original-cols-' +
      block.columns + '"><thead>' + rows[0] + '</thead><tbody>' + rows.slice(1).join('') + '</tbody></table></div>';
  }).join('');
}

function originalSearchText(blocks) {
  return blocks.flatMap(block => {
    if (block.type === 'text') return [block.runs.map(run => run.text).join('')];
    if (block.type === 'table') return originalSearchText(block.rows.flatMap(row => row.flatMap(cell => cell.paragraphs)));
    return [];
  });
}
