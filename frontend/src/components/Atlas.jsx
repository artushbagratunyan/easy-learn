import { Link } from "react-router-dom";
import { Icon, Island } from "./Signs.jsx";

export default function Atlas({ tracks }) {
  return <div className="map-stage">
    <img className="atlas-art" src="/adventure/atlas.webp" alt="" draggable="false"/>
    <svg className="course-thread" viewBox="0 0 1000 562.5" fill="none" aria-hidden="true">
      <path id="thread" d="M158 300C144 462 225 477 369 478S500 330 621 330 665 486 834 486"/>
      <use href="#thread"/>
    </svg>
    {tracks.map(track => <Link key={track.slug} className={'atlas-pin destination theme-' + track.slug}
      to={'/worlds/' + track.slug}>
      <Island slug={track.slug}/>
      <strong><i/>{track.name}<Icon name="next" size={15}/></strong>
    </Link>)}
  </div>;
}
