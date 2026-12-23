import WorldModel from "./WorldModel.jsx";

const paths = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
  atlas: 'M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16',
  missions: 'm6 4-3 3 3 3 3-3zM12 7h9M6 14l-3 3 3 3 3-3zM12 17h9',
  menu: 'M3 6h18M3 12h18M3 18h13',
  close: 'm5 5 14 14M5 19 19 5',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  next: 'm9 5 7 7-7 7',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon: 'M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14ZM17 3v6m-3-3h6',
  play: 'm6 4 13 8-13 8z',
  pause: 'M8 5v14M16 5v14',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 0 1 6 0c0 2.5-3 2-3 5m0 3v.25',
};
export function Icon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'pause' ? 3 : 1.7} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export function Emblem() {
  return <svg className="emblem" aria-hidden="true" viewBox="0 0 40 40" fill="none">
    {/* Open brackets form a rising path; the four steps suggest four worlds. */}
    <path d="M16 5H10L3 12v16l7 7h6v-6h-4l-3-3V14l3-3h4z" fill="currentColor"/>
    <path d="M24 5h6l7 7v16l-7 7h-6v-6h4l3-3V14l-3-3h-4z" fill="currentColor"/>
    <path className="emblem-route" d="M13 25h6v-6h7v-6" strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter"/>
    <path className="emblem-route-end" d="M24 11h6v6h-6z"/>
  </svg>;
}

export const artName = slug => slug === 'javascript' ? 'js' : slug;
export function Island({ slug }) {
  return <span className={'islet islet-' + slug} aria-hidden="true">
    <WorldModel slug={slug}/>
  </span>;
}
