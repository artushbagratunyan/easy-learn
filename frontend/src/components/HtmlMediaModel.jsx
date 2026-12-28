import { Link } from 'react-router-dom';
import { HTML04_ASSET, html04PreviewModel } from '../services/html04Preview.js';
import { documentPreviewModel } from '../services/htmlDocumentPreview.js';

export default function HtmlMediaModel({ code, document = false }) {
  const model = document ? documentPreviewModel(code)?.media : html04PreviewModel(code);
  return <section className="html-media-model" aria-label="Схема изображения и ссылки">
    <h4>Схема результата: безопасная карта и адрес ссылки</h4>
    {model ? <>
      <figure><img src={HTML04_ASSET.src} alt={HTML04_ASSET.alt} />
        <figcaption>{HTML04_ASSET.alt}</figcaption></figure>
      <p>Переход: HTML Island ({HTML04_ASSET.href})</p>
      <Link className="button button-quiet" to={HTML04_ASSET.href}>Открыть HTML Island</Link>
    </> : <p>Схема появится, когда будут записаны h1, ссылка и картинка с выданными адресами и описанием. Другие ресурсы не загружаются.</p>}
    <small>Это ограниченная схема, не исполнение введённого HTML. Завершение подтверждает сервер.</small>
  </section>;
}
