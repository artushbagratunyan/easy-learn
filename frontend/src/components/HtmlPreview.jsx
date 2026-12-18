import { previewDocument } from "../services/previewHtml.js";
import { htmlCapability } from "../services/missionCapabilities.js";

export default function HtmlPreview({ code, mission }) {
  return <div className="html-preview">
    <iframe title="Изолированный предпросмотр HTML" sandbox="" referrerPolicy="no-referrer"
      srcDoc={previewDocument(code, mission ? htmlCapability(mission)?.previewProfile : undefined)} />
    <p>Предпросмотр показывает только безопасные элементы. Результат миссии определяет серверная проверка.</p>
  </div>;
}
