import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Navigation from "./Navigation.jsx";
import { Icon, Emblem, Island } from "./Signs.jsx";
import { ui } from "../i18n/ui.js";
import { useCatalogResource } from "../hooks/useCatalogResource.js";
import { useCatalog } from "../app/CatalogProvider.jsx";
import { useProgress } from "../hooks/useProgress.js";
import { ResourceState, EmptyState } from "./CatalogStates.jsx";
import FinalMissionCard from './FinalMissionCard.jsx';

async function loadIndex(catalog, signal) {
  const tracks = await catalog.getTracks({ signal });
  return Promise.all(tracks.map(track => catalog.getTrack(track.slug, { signal })));
}
function MissionIndex({ onClose }) {
  const resource = useCatalogResource("index", loadIndex);
  const { catalog } = useCatalog();
  const progress = useProgress(catalog.source !== "fixtures");
  return <><ResourceState resource={resource}>{tracks => tracks.some(t => t.missions.length)
    ? tracks.filter(track => track.missions.length).map(track => <section key={track.slug} className={'index-group theme-' + track.slug}>
      <h3><Island slug={track.slug}/>{track.name}</h3>
      {track.missions.map(m => {
        const entry = progress.data?.missions.find(e => e.mission_id === m.id);
        return <Link key={m.id} to={'/missions/' + m.id} onClick={onClose}>
          <small>{String(m.order).padStart(2, "0")}</small>{m.title}
          <span>{entry?.state === "completed" ? "Пройдено" : entry?.state === "locked" ? "Как открыть" : "Открыть"}</span>
          <Icon name="next" size={15}/>
        </Link>;
      })}
    </section>) : <EmptyState title="Миссии ещё не опубликованы"/>}</ResourceState><FinalMissionCard onNavigate={onClose} progress={progress}/></>;
}
function JourneyDialog({ panel, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog className="journey-dialog" aria-labelledby="dialog-title" ref={ref}
    onCancel={onClose} onClick={e => { if (e.target === ref.current) onClose(); }}>
    <div>
      <div className="dialog-heading"><h2 id="dialog-title">{panel === "help" ? "Как играть" : "Все миссии"}</h2>
        <button className="instrument" aria-label="Закрыть" onClick={onClose}><Icon name="close"/></button></div>
      {panel === "help" ? <div className="game-guide">
        <p>Нажми «Начать с HTML» и открой гостевую сессию. В редакторе уже есть заготовка. Исправь её и нажми «Проверить решение».</p>
        <p>Если застрянешь, открывай подсказки по одной. После «Первых слов» откроются CSS и JavaScript. С Python можно начать сразу.</p>
        <p>Прогресс гостя хранится на сервере, а cookie в этом браузере даёт к нему доступ. После 30 дней без активности или 90 дней с начала сессии доступ истечёт. При удалении cookie или смене устройства прежний прогресс не переносится. При уходе со страницы текст редактора сбрасывается.</p>
        <Link className="button button-primary" to="/missions/html-01" onClick={onClose}>К первой миссии <Icon name="arrow"/></Link>
      </div> : <MissionIndex onClose={onClose}/>}
    </div>
  </dialog>;
}

export default function Header({ theme, onToggleTheme, paused, onPause }) {
  const { pathname } = useLocation();
  const [panel, setPanel] = useState(null);
  const close = () => setPanel(null);
  const menu = panel === "menu";
  useEffect(close, [pathname]);
  useEffect(() => {
    if (!menu) return;
    const escape = e => { if (e.key === 'Escape') setPanel(null); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [menu]);
  return <>
    {menu && <button className="journey-scrim" aria-label="Свернуть меню" onClick={close}/>}
    <header className="mast">
      <Link className="wordmark" to="/" onClick={close} aria-label="Easy Learn — главная"><Emblem/>easy<span>learn</span></Link>
      <button className="instrument mobile-menu" aria-label={menu ? ui("closeMenu") : ui("openMenu")}
        aria-expanded={menu} onClick={() => setPanel(menu ? null : "menu")}><Icon name={menu ? "close" : "menu"}/></button>
      <div className={'flight-menu' + (menu ? ' open' : '')}>
        <Navigation onNavigate={close} onMissions={() => setPanel("index")} onHelp={() => setPanel("help")} />
      </div>
      <div className="instruments">
        <button className="instrument help-button" aria-label="Как играть" title="Как играть" onClick={() => setPanel("help")}><Icon name="help" size={21}/></button>
        <button className="instrument theme-control" onClick={onToggleTheme}
          aria-label={theme === "dark" ? ui("lightTheme") : ui("darkTheme")} title={theme === "dark" ? ui("lightTheme") : ui("darkTheme")}>
          <Icon name={theme === "dark" ? "sun" : "moon"} size={21}/>
        </button>
        <button className="instrument motion-control" onClick={onPause} title={paused ? "Включить движение" : "Пауза анимации"}
          aria-label={paused ? "Включить движение" : "Пауза анимации"}><Icon name={paused ? "play" : "pause"} size={16}/></button>
      </div>
    </header>
    {(panel === "index" || panel === "help") && <JourneyDialog panel={panel} onClose={close}/>}
  </>;
}
