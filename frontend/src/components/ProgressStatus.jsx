import { progressMessage } from '../services/progressApi.js';
export default function ProgressStatus({ progress, mission }) {
  if (progress.status === 'disabled') return null;
  const entry = progress.data?.missions.find(m => m.mission_id === mission.id && m.content_version === mission.content_version);
  const world = progress.data?.worlds.find(w => w.track === mission.track);
  return <section className="learning-panel" aria-label="Серверный прогресс" aria-busy={progress.status === 'loading'}>
    <p role="status">{progress.status === 'loading' ? 'Загружаем серверный прогресс…' : progress.status === 'error' ? progressMessage(progress.error) :
      entry?.state === 'completed' ? 'Эта версия миссии завершена. Прогресс восстановлен с сервера.' :
      entry?.state === 'available' ? 'Миссия доступна. Сервер сохраняет результат проверки.' :
      entry?.state === 'locked' ? `Миссия закрыта. Сначала завершите: ${entry.requires.join(', ') || 'предыдущие миссии'}.` : 'Сервер не подтвердил доступ к этой версии миссии.'}</p>
    {progress.status !== 'loading' && <button type="button" className="button button-quiet" onClick={progress.reload}>Обновить прогресс</button>}
    {progress.status === 'ready' && world && <p>Завершено {world.completed} из {world.published_total} опубликованных миссий.</p>}
    {progress.error?.status === 401 && <button type="button" className="button button-quiet" onClick={progress.start}>Начать гостевую сессию</button>}
    {progress.status === 'error' && progress.error.status === 404 && <p>Проверка без сохранения остаётся доступна, если её поддерживает сервер.</p>}
  </section>;
}
