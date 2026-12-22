export default function IntroPreview({ mission, code, passed, support }) {
  if (mission.track !== 'css') return <div className="console-preview" role="region" aria-label="Результат вывода">
    <div className="console-bar"><span aria-hidden="true">● ● ●</span><span>OUTPUT</span></div>
    <pre aria-live="polite">{passed ? <><span className="console-prompt">› </span>{support.output}</> : <span className="console-idle">Результат появится после успешной проверки.</span>}</pre>
    <p>Проверка одной команды со строкой. Произвольные программы не выполняются.</p>
  </div>;
  // Only bounded color/radius values reach React styles, never learner CSS text.
  const match = /^\s*\.portal\s*\{([^{}]*)\}\s*$/.exec(code);
  let background = '#334155', borderRadius = '0px';
  for (const declaration of (match?.[1] || '').split(';')) {
    const [name, value, extra] = declaration.split(':').map(s => s.trim().toLowerCase());
    if (extra !== undefined || !value) continue;
    if ((name === 'background' || name === 'background-color') && /^#[\da-f]{6}$/.test(value)) background = value;
    if ((name === 'background' || name === 'background-color') && /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/.test(value)) background = value;
    if (name === 'border-radius' && /^\d{1,2}px$/.test(value)) borderRadius = value;
  }
  return <div className="portal-preview"><div className="portal-grid"><span style={{ background, borderRadius }} className="portal-sample">Открыть портал <span aria-hidden="true">↗</span></span></div>
    <p>Фон и скругление меняются во время ввода. Решение проверяет сервер.</p></div>;
}
