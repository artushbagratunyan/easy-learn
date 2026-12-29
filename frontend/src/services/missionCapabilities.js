// Explicit client support, mirrored by trusted backend registrations. Future
// missions need their own entry and a reviewed validator before publication.
import { cssProfile } from './cssIR.js';
import jsManifest from './jsManifest.json' with { type: 'json' };
import pythonManifest from './pythonManifest.json' with {type:'json'};
const HTML_MISSIONS = {
  'html-05': {
    version: 1, checkType: 'html_structure', previewProfile: 'grouping', criteria: ['syntax', 'grouping', 'text'],
    introduction: 'Объедини сведения об исследователе в карточку.', editor: { minRows: 7, maxRows: 16 },
    codeTitle: 'Собери карточку', previewTitle: 'Карточка исследователя',
    sceneInitial: 'Сведения ждут свою карточку', sceneSuccess: 'Карточка готова!',
    successText: 'Ты сгруппировал заголовок и два абзаца в одном div.',
  },
  'html-06': {
    version: 1, checkType: 'html_structure', previewProfile: 'landmarks', criteria: ['syntax', 'landmarks', 'text'],
    introduction: 'Раздели страницу маяка на смысловые области.', editor: { minRows: 9, maxRows: 18 },
    codeTitle: 'Разметь области страницы', previewTitle: 'Семантический маяк',
    sceneInitial: 'Маяк ждёт свои области', sceneSuccess: 'Области страницы готовы!',
    successText: 'Ты выделил вводную часть, главное содержание и завершение.',
  },
  'html-07': {
    version: 1, checkType: 'html_structure', previewProfile: 'island_document_v1',
    criteria: ['syntax', 'document', 'landmarks', 'grouping', 'text', 'link', 'image', 'alt'],
    introduction: 'Собери базу исследователя из знакомых HTML-блоков.', editor: { minRows: 12, maxRows: 22 },
    codeTitle: 'Собери полный HTML-документ', previewTitle: 'База исследователя',
    sceneInitial: 'База ждёт свою страницу', sceneSuccess: 'HTML Island завершён!',
    successText: 'Ты собрал полный HTML5-документ и завершил семь HTML-миссий.',
  },
  'html-04': {
    version: 1, checkType: 'html_structure', previewProfile: 'media_links',
    criteria: ['syntax', 'heading', 'link', 'image', 'alt'],
    introduction: 'Прикрепи карту и переход на страницу острова.',
    editor: { minRows: 5, maxRows: 14 }, codeTitle: 'Добавь ссылку и карту', previewTitle: 'Твой путеводитель',
    sceneInitial: 'Карта ждёт своего места', sceneSuccess: 'Путеводитель готов!',
    successText: 'Ты добавил ссылку, карту и её текстовое описание.',
  },
  "html-01": {
    version: 2, checkType: "html_structure", previewProfile: "first_words",
    criteria: ["empty", "syntax", "paragraph", "text"],
    introduction: "Твоё первое приветствие на HTML Island.",
    layout: "first_words", editor: { minRows: 2, maxRows: 10 },
    sceneInitial: "Приветствие ждёт тебя", sceneSuccess: "Остров тебя услышал!",
  },
  "html-02": {
    version: 1, checkType: "html_structure", previewProfile: "headings",
    criteria: ["headings", "text", "syntax"], introduction: "Название острова и его первый раздел.",
    editor: { minRows: 4, maxRows: 12 }, codeTitle: "Разметь заголовки и абзац", previewTitle: "Твоя страница",
    sceneInitial: "Остров ждёт своё название", sceneSuccess: "Название острова готово!",
    successText: "Ты разделил название страницы, раздел и абзац.",
  },
  "html-03": {
    version: 1, checkType: "html_structure", previewProfile: "lists",
    criteria: ["lists", "text", "syntax"], introduction: "Собери снаряжение и запиши шаги маршрута.",
    editor: { minRows: 6, maxRows: 14 }, codeTitle: "Собери два списка", previewTitle: "Твоё снаряжение",
    sceneInitial: "Снаряжение ждёт тебя", sceneSuccess: "Снаряжение готово!",
    successText: "Ты собрал список предметов и последовательность действий.",
  },
};

const INTRO_MISSIONS = {
  "css-01": { version: 1, checkType: "css_portal", language: "CSS", filename: "portal.css", criteria: ["syntax", "color", "radius"],
    introduction: "Придай порталу цвет и форму.", codeTitle: "Раскрась портал", previewTitle: "Твой портал", editor: { minRows: 7, maxRows: 14 },
    sceneInitial: "Портал ждёт твоих стилей", sceneSuccess: "Портал готов!", successText: "Ты изменил цвет и скругление с помощью CSS.", output: null },
  "javascript-01": { version: 1, checkType: "js_greeting", language: "JavaScript", filename: "signal.js", criteria: ["syntax", "text"],
    introduction: "Одна строка — первый сигнал из города.", codeTitle: "Отправь сообщение", previewTitle: "Консоль", editor: { minRows: 5, maxRows: 12 },
    sceneInitial: "Город ждёт твой сигнал", sceneSuccess: "Сигнал получен!", successText: "Твоя первая команда JavaScript вывела сообщение.", output: "Привет, JavaScript!" },
  "python-01": { version: 1, checkType: "python_greeting", language: "Python", filename: "hello.py", criteria: ["syntax", "text"],
    introduction: "Первое сообщение в Python Universe.", codeTitle: "Поздоровайся со Вселенной", previewTitle: "Консоль", editor: { minRows: 5, maxRows: 12 },
    sceneInitial: "Вселенная ждёт приветствие", sceneSuccess: "Контакт установлен!", successText: "Ты написал свою первую команду Python.", output: "Привет, Python!" },
};

export function missionCapability(mission) {
  if (mission.id === 'final-01' && mission.track === null && mission.content_version === 1 && mission.check_type === 'final_composite') {
    const criteria = ['envelope', 'limit', ...['html', 'css', 'javascript', 'python'].flatMap(track =>
      missionCapability({ id: `${track}-07`, track, content_version: 1,
        check_type: ({ html: 'html_structure', css: 'css_structure', javascript: 'js_bounded', python: 'python_bounded' })[track] }).criteria.map(c => `${track}.${c}`))];
    return { version: 1, checkType: 'final_composite', criteria, layout: 'final_portfolio' };
  }
  if(mission.track==='python'&&mission.content_version===1&&mission.check_type==='python_bounded'&&Object.hasOwn(pythonManifest,mission.id)){
    const p=pythonManifest[mission.id];return {version:1,checkType:'python_bounded',language:'Python',filename:'mission.py',previewProfile:'python_bounded_v1',
      criteria:p.criteria,introduction:p.title,codeTitle:p.title,previewTitle:'Твоя учебная модель Python',editor:{minRows:8,maxRows:24},
      sceneInitial:'Вселенная ждёт решение',sceneSuccess:mission.id==='python-07'?'Python Universe завершён!':'Решение принято!',successText:'Сервер проверил поведение на наборах входных данных.'};
  }
  if (mission.track === "html") return htmlCapability(mission);
  if(mission.track==='javascript'&&mission.content_version===1&&mission.check_type==='js_bounded'&&Object.hasOwn(jsManifest,mission.id)) {
    const p=jsManifest[mission.id];
    return {version:1,checkType:'js_bounded',language:'JavaScript',filename:'mission.js',previewProfile:'js_bounded_v1',
      criteria:p.criteria,introduction:p.title,codeTitle:p.title,previewTitle:'Твоя учебная модель',editor:{minRows:8,maxRows:24},
      sceneInitial:'Город ждёт твоё решение',sceneSuccess:mission.id==='javascript-07'?'JavaScript City завершён!':'Решение принято!',
      successText:'Сервер проверил поведение программы на наборах входных данных.'};
  }
  if (mission.track === 'css' && mission.check_type === 'css_structure') {
    const p = cssProfile(mission.id, mission.content_version);
    return p ? { version: 1, checkType: 'css_structure', language: 'CSS', filename: 'mission.css',
      previewProfile: 'css_finite_v1', criteria: p.criteria, introduction: p.introduction,
      codeTitle: p.title, previewTitle: 'Твоя схема CSS', editor: p.editor,
      sceneInitial: p.scene.initial, sceneSuccess: p.scene.success, successText: p.scene.success } : null;
  }
  const support = INTRO_MISSIONS[mission.id];
  return mission.id === `${mission.track}-01` && support?.version === mission.content_version && support.checkType === mission.check_type ? support : null;
}

export function htmlCapability(mission) {
  const support = HTML_MISSIONS[mission.id];
  return mission.track === "html" && support?.version === mission.content_version &&
    support.checkType === mission.check_type ? support : null;
}
