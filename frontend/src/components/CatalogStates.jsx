export function LoadingState({ headingTag: Heading = "h2" }) {
  return <section className="state-panel" role="status" aria-live="polite" aria-busy="true">
    <span className="loading-mark" aria-hidden="true" /><Heading>Загружаем учебный путь</Heading>
    <p>Получаем материалы из выбранного источника.</p>
  </section>;
}
export function ErrorState({ error, onRetry, headingTag: Heading = "h2" }) {
  const messages = {
    network: "Нет связи с каталогом. Проверь подключение и попробуй ещё раз.",
    format: "Каталог вернул данные неожиданного формата. Попробуй загрузить их ещё раз.",
    not_found: "Материал не найден в выбранном источнике. Каталог может быть ещё не опубликован.",
  };
  return <section className="state-panel" role="alert">
    <Heading>{error?.kind === "not_found" ? "Материал не найден" : "Не удалось загрузить материалы"}</Heading>
    <p>{messages[error?.kind] || "Каталог временно недоступен. Попробуй ещё раз позже."}</p>
    {onRetry && <button className="button button-quiet" type="button" onClick={onRetry}>Повторить загрузку</button>}
  </section>;
}
export function EmptyState({ title = "Материалы готовятся", children }) {
  return <section className="state-panel"><h3>{title}</h3><p>{children || "В выбранном источнике пока нет опубликованных материалов этого раздела."}</p></section>;
}
export function ResourceState({ resource, children, headingTag }) {
  if (resource.status === "loading") return <LoadingState headingTag={headingTag} />;
  if (resource.status === "error") return <ErrorState error={resource.error} onRetry={resource.retry} headingTag={headingTag} />;
  return children(resource.data);
}
