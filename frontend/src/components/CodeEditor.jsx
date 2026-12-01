import { useRef } from "react";
import { byteLength, MAX_CODE_BYTES } from "../services/checkApi.js";

function highlight(code) {
  return code.split(/(<!--[^]*?-->|<![^>]*>|<\/?[a-z][^>]*>|&(?:#\d+|#x[\da-f]+|[a-z]+);)/gi).map((part, index) => {
    const type = part.startsWith("<!--") ? "comment" : part.startsWith("<") ? "tag" : part.startsWith("&") ? "entity" : "text";
    return <span className={`syntax-${type}`} key={index}>{part}</span>;
  });
}

export default function CodeEditor({ value, onChange }) {
  const mirror = useRef(null);
  const lines = useRef(null);
  const bytes = byteLength(value);
  const count = value.split("\n").length;
  const syncScroll = (event) => {
    if (mirror.current) { mirror.current.scrollTop = event.currentTarget.scrollTop; mirror.current.scrollLeft = event.currentTarget.scrollLeft; }
    if (lines.current) lines.current.scrollTop = event.currentTarget.scrollTop;
  };
  return <>
    <div className="editor-meta"><span><span className="file-dot" aria-hidden="true" /> index.html <small>HTML · UTF-8</small></span><span className={bytes > MAX_CODE_BYTES ? "editor-limit" : ""}>
      {bytes.toLocaleString("ru-RU")} / {MAX_CODE_BYTES.toLocaleString("ru-RU")} байт</span></div>
    <div className="code-editor">
      <pre className="editor-lines" aria-hidden="true" ref={lines}>{Array.from({ length: count }, (_, i) => `${i + 1}\n`)}</pre>
      <div className="editor-input-wrap">
        <pre className="editor-highlight" aria-hidden="true" ref={mirror}><code>{highlight(value)}{"\n"}</code></pre>
        <textarea aria-label="HTML-код решения" aria-describedby="editor-help" value={value} onChange={(event) => onChange(event.target.value)}
          onScroll={syncScroll} spellCheck="false" autoCapitalize="off" autoComplete="off" autoCorrect="off" />
      </div>
    </div>
    <p id="editor-help" className="editor-help">Пишите HTML здесь. Tab переводит фокус к следующему элементу.</p>
    {bytes > MAX_CODE_BYTES && <p className="editor-limit" role="alert">Код превышает лимит 32 КБ. Сократите его перед проверкой.</p>}
  </>;
}
