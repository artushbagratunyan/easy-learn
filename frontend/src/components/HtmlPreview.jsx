import { previewDocument } from "../services/previewHtml.js";
import { htmlCapability } from "../services/missionCapabilities.js";
import HtmlMediaModel from './HtmlMediaModel.jsx';

export default function HtmlPreview({ code, mission }) {
  const profile = mission ? htmlCapability(mission)?.previewProfile : undefined;
  return <div className="html-preview">
    <iframe title="Изолированный предпросмотр HTML" sandbox="" referrerPolicy="no-referrer"
      srcDoc={previewDocument(code, profile)} />
    {profile === 'media_links' && <HtmlMediaModel code={code} />}
    {profile === 'island_document_v1' && <>
      <p>Ограниченная схема body: head и title не исполняются, ссылка и карта показаны отдельно.</p>
      <HtmlMediaModel code={code} document />
    </>}
    <p>Предпросмотр показывает только безопасные элементы. Результат миссии определяет серверная проверка.</p>
  </div>;
}
