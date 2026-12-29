import { useEffect, useRef, useState } from "react";
import { byteLength, MAX_CODE_BYTES } from "../services/checkApi.js";

function highlight(code) {
  return code.split(/(<!--[^]*?-->|<![^>]*>|<\/?[a-z][^>]*>|&(?:#\d+|#x[\da-f]+|[a-z]+);)/gi).map((part, index) => {
    const type = part.startsWith("<!--") ? "comment" : part.startsWith("</") ? "tag-close" : part.startsWith("<") ? "tag" : part.startsWith("&") ? "entity" : "text";
    return <span className={`syntax-${type}`} key={index}>{part}</span>;
  });
}

export default function CodeEditor({ value, onChange, sizing, firstWords = false, language = "HTML", filename = "index.html", maxBytes = MAX_CODE_BYTES, helpId = 'editor-help' }) {
  const mirror = useRef(null);
  const lines = useRef(null);
  const bytes = byteLength(value);
  const count = value.split("\n").length;
  const inputWrap = useRef(null);
  const [columns, setColumns] = useState(32);
  useEffect(() => {
    const element = inputWrap.current;
    if (!sizing || !element) return;
    const measure = () => {
      if (inputWrap.current === element) setColumns(Math.max(12, Math.floor((element.clientWidth - 20) / 9.6)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [sizing]);
  const visualRows = value.split("\n").reduce((sum, line) => sum + Math.max(1, Math.ceil([...line].length / columns)), 0);
  const rows = sizing ? Math.min(sizing.maxRows, Math.max(sizing.minRows, visualRows)) : undefined;
  const syncScroll = (event) => {
    if (mirror.current) { mirror.current.scrollTop = event.currentTarget.scrollTop; mirror.current.scrollLeft = event.currentTarget.scrollLeft; }
    if (lines.current) lines.current.scrollTop = event.currentTarget.scrollTop;
  };
  return <>
    <div className="editor-meta"><span><span className="file-dot" aria-hidden="true" /> {filename} <small>{language} · UTF-8</small></span><span className={bytes > maxBytes ? "editor-limit" : ""}>
      {bytes.toLocaleString("ru-RU")} / {maxBytes.toLocaleString("ru-RU")} байт</span></div>
    <div className={`code-editor${sizing ? " code-editor-compact" : ""}`} style={sizing ? { "--editor-rows": rows } : undefined}>
      <pre className="editor-lines" aria-hidden="true" ref={lines}>{Array.from({ length: count }, (_, i) => `${i + 1}\n`)}</pre>
      <div className="editor-input-wrap" ref={inputWrap}>
        <pre className="editor-highlight" aria-hidden="true" ref={mirror}><code>{language === "HTML" ? highlight(value) : value}{"\n"}</code></pre>
        <textarea aria-label={`${language}-код решения`} aria-describedby={helpId} value={value} onChange={(event) => onChange(event.target.value)}
          onScroll={syncScroll} wrap={sizing ? "soft" : "off"} spellCheck="false" autoCapitalize="off" autoComplete="off" autoCorrect="off" />
      </div>
    </div>
    <p id={helpId} className={`editor-help${sizing ? " editor-help-compact" : ""}`}>{firstWords ? "Меняй буквы внутри < >. Текст приветствия оставь. Tab переводит фокус к кнопке проверки." : `Пишите ${language} здесь. Tab переводит фокус к следующему элементу.`}</p>
    {bytes > maxBytes && <p className="editor-limit" role="alert">{maxBytes === MAX_CODE_BYTES ? 'Код превышает лимит 32 КБ. Сократите его перед проверкой.' : 'Код превышает лимит учебной среды 8192 байта. Сократите решение.'}</p>}
  </>;
}
