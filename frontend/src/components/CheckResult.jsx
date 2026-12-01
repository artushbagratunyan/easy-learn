const LABELS = { document: "Документ", header: "Шапка", main: "Основная область", list: "Список" };
export default function CheckResult({ result, stale, error, pending }) {
  if (pending) return <p role="status">Проверяем решение…</p>;
  if (error) return <p role="alert" className="check-error">{error}</p>;
  if (!result) return <p className="check-instruction">Проверьте решение, когда будете готовы.</p>;
  if (stale) return <p role="status" className="check-stale">Код изменён после проверки. Проверьте новую версию.</p>;
  if (result.passed) return <p role="status" className="check-success">Миссия пройдена! Структура HTML верна.</p>;
  return <div role="status" className="check-feedback"><p>Пока есть что исправить:</p><ul>{result.feedback.map((item, index) =>
    <li key={`${item.criterion}-${index}`}><strong>{LABELS[item.criterion]}:</strong> {item.message}</li>)}</ul></div>;
}
