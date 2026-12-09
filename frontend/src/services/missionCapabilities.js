// Explicit client support, mirrored by trusted backend registrations. Future
// missions need their own entry after publication and a reviewed validator.
const HTML_MISSIONS = {
  "html-01": {
    version: 2, checkType: "html_structure", previewProfile: "first_words",
    criteria: ["empty", "syntax", "paragraph", "text"],
    introduction: "Твоё первое приветствие на HTML Island.",
    layout: "first_words", editor: { minRows: 2, maxRows: 10 },
    sceneInitial: "Приветствие ждёт тебя", sceneSuccess: "Остров тебя услышал!",
  },
};

export function htmlCapability(mission) {
  const support = HTML_MISSIONS[mission.id];
  return mission.track === "html" && support?.version === mission.content_version &&
    support.checkType === mission.check_type ? support : null;
}
