import { Fragment } from "react";
function InlineText({ text }) {
  return text.split(/(`[^`]+`)/g).map((part, index) => part.startsWith("`") && part.endsWith("`")
    ? <code key={index}>{part.slice(1, -1)}</code> : <Fragment key={index}>{part}</Fragment>);
}
export default function ContentText({ text }) {
  // Only presentation of plain text and fenced examples. No HTML/Markdown execution.
  const pieces = text.split(/```(?:[a-z]+)?\r?\n([\s\S]*?)```/g);
  return <div className="content-text">{pieces.map((part, index) => index % 2
    ? <pre key={index} tabIndex={0} aria-label="Пример кода"><code>{part}</code></pre>
    : part.trim() && <p key={index}><InlineText text={part} /></p>)}</div>;
}
