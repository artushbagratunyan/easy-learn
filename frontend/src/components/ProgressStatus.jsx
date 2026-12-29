import { Link, useLocation } from "react-router-dom";
import { isMissionId } from "../services/catalogSchema.js";
import { progressMessage } from "../services/progressApi.js";

const titles = { "html-01": "Первые слова", "html-02": "Название острова", 'html-03': 'Снаряжение', 'html-04': 'Путеводитель',
  'html-05': 'Карточка исследователя', 'html-06': 'Семантический маяк', 'html-07': 'База исследователя', 'css-01': 'Цвет портала', 'css-02': 'Контуры острова', 'css-03': 'Карточки команды', 'css-04': 'Типографика карты', 'css-05': 'Гибкая команда', 'css-06': 'Сетка сокровищ', 'css-07': 'Остров на телефоне' };

function firstStep(mission, entry, progress) {
  const entries = progress.data?.missions || [];
  const visited = new Set([mission.id]);
  let required = entry?.requires ?? mission.prerequisites;
  while (required?.length) {
    const id = required.find(candidate => !visited.has(candidate) &&
      !entries.some(item => item.mission_id === candidate && item.state === "completed"));
    if (!id) break;
    visited.add(id);
    const step = entries.find(item => item.mission_id === id);
    if (step?.state !== "locked") return id;
    required = step.requires;
  }
  return null;
}

export function useReturnMission() {
  const value = useLocation().state?.returnMission;
  return isMissionId(value?.id) && typeof value.title === "string" ? value : null;
}

export default function ProgressStatus({ progress, mission }) {
  const returnMission = useReturnMission();
  if (progress.status === "disabled") return null;
  const entry = progress.data?.missions.find(m => m.mission_id === mission.id && m.content_version === mission.content_version);
  const world = progress.data?.worlds.find(w => w.track === mission.track);
  const guest = progress.error?.status === 401;
  const locked = entry?.state === "locked";
  const required = (guest || locked) && firstStep(mission, entry, progress);
  const loading = progress.status === "loading";
  const complete = entry?.state === "completed";
  const message = loading ? "Проверяем доступ…" : guest ? (
    progress.cookieMissing ? "Разреши этому сайту сохранять cookie и попробуй ещё раз." :
    required ? "Для этой миссии нужна предыдущая. Начни с неё и вернись сюда." :
    "Гостевая сессия отсутствует или истекла. Начни новую, чтобы сохранять результаты."
  ) : progress.status === "error" ? progressMessage(progress.error) :
    complete ? "Эта версия миссии завершена. Прогресс восстановлен с сервера." :
    entry?.state === "available" ? "Миссия доступна." :
    locked ? "Миссия закрыта. Пройди предыдущую, чтобы открыть редактор." :
    "Доступ к этой миссии пока не подтверждён.";
  return <section className={`mission-progress${required ? " mission-prerequisite" : ""}`} aria-label="Прогресс" aria-busy={loading}>
    <div className="mission-progress-copy">
      <p role="status">{message}</p>
      {guest && <p>Гостевой прогресс хранится на сервере, а этот браузер сохраняет cookie сессии для доступа к нему. Сессия действует до 30 дней без активности и не дольше 90 дней с её начала. При удалении cookie, смене устройства или истечении сессии доступ к прежнему прогрессу потеряется; автоматически перенести его нельзя.</p>}
      {!loading && complete && world && <p>Завершено {world.completed} из {world.published_total} опубликованных миссий.</p>}
    </div>
    {required && <Link className="button button-primary prerequisite-link" to={`/missions/${required}`}
      state={{ returnMission: returnMission || { id: mission.id, title: mission.title } }}>
      Пройти «{titles[required] || required}» <span aria-hidden="true">→</span>
    </Link>}
    {guest && <button type="button" className={required ? "progress-refresh" : "button button-primary guest-start"}
      onClick={progress.start}>Начать гостевую сессию</button>}
    {!loading && !guest && <button type="button" className="progress-refresh" onClick={progress.reload}>Обновить прогресс</button>}
  </section>;
}
