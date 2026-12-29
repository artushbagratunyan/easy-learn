const LABELS = { empty: "Начало", syntax: "Синтаксис", paragraph: "Абзац", text: "Сообщение", color: "Цвет", radius: "Скругление", headings: "Заголовки", lists: "Списки", heading: 'Заголовок', link: 'Ссылка', image: 'Изображение', alt: 'Описание', grouping: 'Группировка', landmarks: 'Области страницы', document: 'Документ', complexity: 'Ограничения', selector: 'Селектор', properties: 'Свойства', width: 'Ширина', padding: 'Отступ', border: 'Рамка', typography: 'Типографика', flex: 'Flexbox', grid: 'Сетка', gap: 'Промежуток', media: 'Узкий экран' };
export default function CheckResult({ result, stale, error, pending, successText }) {
  if (pending) return <p role="status">Проверяем решение…</p>;
  if (error) return <p role="alert" className="check-error">{error}</p>;
  if (!result) return <p className="check-instruction">Проверьте решение, когда будете готовы.</p>;
  if (stale) return <p role="status" className="check-stale">Код изменён после проверки. Проверьте новую версию.</p>;
  if (result.passed) return <p role="status" className="check-success">
    <span className="success-checkmark" aria-hidden="true">✓</span>
    <span><strong>Миссия пройдена!</strong> {successText || "Твоё приветствие оживило остров."}</span>
  </p>;
  return <div role="status" className="check-feedback"><p>Пока есть что исправить:</p><ul>{result.feedback.map((item, index) =>
    <li key={`${item.criterion}-${index}`}><strong>{LABELS[item.criterion] || ({unsupported:'Учебная среда',initial:'Начальное значение',update:'Обновление',output:'Вывод',input:'Вход',branches:'Ветви',boundary:'Граница',array:'Массив',replace:'Замена',preserve:'Сохранение',function:'Функция',search:'Поиск',cases:'Примеры',fixture:'Заготовка',event:'Событие',filter:'Фильтрация',render:'Текст',sequence:'Последовательность',state:'Состояние',functions:'Функции',count:'Количество'})[item.criterion] || 'Проверка'}:</strong> {item.message}</li>)}</ul></div>;
}
