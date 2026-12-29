import { useEffect, useMemo, useRef, useState } from 'react';
import { cssProfile, parseCssIR, cssSyntaxStatus } from '../services/cssIR.js';
import { cssPreviewDocument, verifyCssProfile } from '../services/cssPreview.js';

export default function CssPreview({ mission, code }) {
  const profile = cssProfile(mission.id, mission.content_version);
  const holder = useRef(null);
  const [integrity, setIntegrity] = useState('checking');
  const [width, setWidth] = useState(0), [preset, setPreset] = useState('auto');
  const [theme, setTheme] = useState(() => typeof document === 'undefined' ? 'light' : document.documentElement.dataset.theme || 'dark');
  useEffect(() => {
    let active = true; setIntegrity('checking');
    verifyCssProfile(mission.id, mission.content_version).then(ok => { if (active) setIntegrity(ok ? 'verified' : 'blocked'); });
    return () => { active = false; };
  }, [mission.id, mission.content_version]);
  useEffect(() => {
    const update = () => setTheme(document.documentElement.dataset.theme || 'dark');
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const measure = () => setWidth(Math.floor(element.clientWidth));
    measure(); const observer = new ResizeObserver(measure); observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const ir = useMemo(() => parseCssIR(mission.id, mission.content_version, code), [mission.id, mission.content_version, code]);
  const syntax = useMemo(() => ir ? 'parsed' : cssSyntaxStatus(code), [ir, code]);
  const html = integrity === 'verified' && mission.check_type === 'css_structure'
    ? cssPreviewDocument(mission.id, mission.content_version, ir, theme) : null;
  if (!profile) return <p>Этот профиль CSS недоступен.</p>;
  return <div className="css-preview">
    <p>Это ограниченная схема: она показывает только перечисленные значения упражнения, а не все возможности CSS. Завершение подтверждает только сервер.</p>
    <label>Ширина схемы <select aria-label="Ширина CSS-preview" value={preset} onChange={e => setPreset(e.target.value)}>
      <option value="auto">По доступному месту</option><option value="240">До 240px</option><option value="320">До 320px</option><option value="768">До 768px</option>
    </select></label>
    <p className="css-preview-width" aria-live="polite">Фактическая ширина iframe: {width} CSS px.</p>
    {mission.id === 'css-07' && <p>Ожидание: ≤600px — одна колонка; ≥601px — три. Выбранный предел не увеличивает доступное место.</p>}
    <div ref={holder} className={`css-preview-frame css-preview-width-${preset}`}>
      {html && width >= profile.preview.minimum_viewport_width_px
        ? <iframe title={`CSS: ${profile.title} — ограниченная схема`} sandbox="" referrerPolicy="no-referrer" tabIndex={-1}
          height={profile.preview.viewport_height_px} srcDoc={html} />
        : <p className="css-preview-placeholder" role="status">{integrity === 'blocked'
          ? 'Не удалось проверить фиксированные стили. Нужны Web Crypto и HTTPS или localhost; небезопасный fallback отключён.'
          : width > 0 && width < profile.preview.minimum_viewport_width_px ? 'Для наглядной схемы нужно 240 CSS px. Ожидаемый результат описан в задании.'
          : integrity === 'checking' ? 'Проверяем фиксированные стили…' : syntax === 'invalid'
            ? 'Не удалось разобрать запись CSS. Проверь скобки, двоеточия и завершение правила.'
            : 'Схема не поддерживает это правило или значение, либо решение ещё не закончено. Это не обязательно ошибка CSS: сверься с условиями упражнения и допустимыми значениями ниже.'}</p>}
    </div>
    <details className="css-fixture"><summary>Готовый HTML (только чтение)</summary><pre><code>{profile.html}</code></pre></details>
    <details className="css-domain"><summary>Допустимые значения этого упражнения</summary><ul>
      {Object.entries(profile.grammar.base_properties).map(([key, domain]) => <li key={key}><code>{key}</code>: {domain.canonical_values.join(' / ')}</li>)}
    </ul>{mission.id === 'css-07' && <p>В media: grid-template-columns — repeat(1,1fr) или repeat(2,1fr).</p>}</details>
  </div>;
}
