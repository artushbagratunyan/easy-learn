// Explicit client support, mirrored by trusted backend registrations. Future
// missions need their own entry and a reviewed validator before publication.
const HTML_MISSIONS = {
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

export function htmlCapability(mission) {
  const support = HTML_MISSIONS[mission.id];
  return mission.track === "html" && support?.version === mission.content_version &&
    support.checkType === mission.check_type ? support : null;
}
