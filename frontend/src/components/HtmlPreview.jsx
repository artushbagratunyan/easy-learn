import { previewDocument } from "../services/previewHtml.js";

export default function HtmlPreview({ code }) {
  return <div className="html-preview">
    <iframe title="Изолированный предпросмотр HTML" sandbox="" referrerPolicy="no-referrer"
      srcDoc={previewDocument(code)} />
    <p>Предпросмотр показывает только безопасные элементы. Результат миссии определяет серверная проверка.</p>
  </div>;
}
