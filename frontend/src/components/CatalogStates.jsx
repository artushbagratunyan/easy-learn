export function LoadingState() {
  return <section className="state-panel" role="status" aria-live="polite" aria-busy="true">
    <span className="loading-mark" aria-hidden="true" /><h2>Загружаем учебный путь</h2>
    <p>Получаем материалы из выбранного источника.</p>
  </section>;
}
export function ErrorState({ error, onRetry }) {
  const messages = {
    network: "Нет связи с каталогом. Проверь подключение и попробуй ещё раз.",
    format: "Каталог вернул данные неожиданного формата. Попробуй загрузить их ещё раз.",
    not_found: "Материал не найден в выбранном источнике. Каталог может быть ещё не опубликован.",
  };
  return <section className="state-panel" role="alert">
    <h2>{error?.kind === "not_found" ? "Материал не найден" : "Не удалось загрузить материалы"}</h2>
    <p>{messages[error?.kind] || "Каталог временно недоступен. Попробуй ещё раз позже."}</p>
    {onRetry && <button className="button button-quiet" type="button" onClick={onRetry}>Повторить загрузку</button>}
  </section>;
}
export function EmptyState({ title = "Материалы готовятся", children }) {
  return <section className="state-panel"><h3>{title}</h3><p>{children || "В выбранном источнике пока нет опубликованных материалов этого раздела."}</p></section>;
}
export function ResourceState({ resource, children }) {
  if (resource.status === "loading") return <LoadingState />;
  if (resource.status === "error") return <ErrorState error={resource.error} onRetry={resource.retry} />;
  return children(resource.data);
}
