// Explicit client support, mirrored by trusted backend registrations. Future
// missions need their own entry after publication and a reviewed validator.
const HTML_MISSIONS = {
  "html-01": {
    version: 2, checkType: "html_structure", previewProfile: "first_words",
    criteria: ["empty", "syntax", "paragraph", "text"],
    introduction: "Начни с двух тегов: прочитай объяснение, измени код и проверь свой первый абзац.",
    sceneInitial: "Приветствие ждёт своего абзаца", sceneSuccess: "Первый шаг сделан!",
  },
};

export function htmlCapability(mission) {
  const support = HTML_MISSIONS[mission.id];
  return mission.track === "html" && support?.version === mission.content_version &&
    support.checkType === mission.check_type ? support : null;
}
