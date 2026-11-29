import { Link } from "react-router-dom";
export default function Breadcrumbs({ items }) {
  return <nav className="breadcrumbs" aria-label="Хлебные крошки"><ol>
    <li><Link to="/">Главная</Link></li>
    {items.map((item, index) => <li key={`${index}-${item.label}`}>
      {item.to && index < items.length - 1 ? <Link to={item.to}>{item.label}</Link>
        : <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>}
    </li>)}
  </ol></nav>;
}
