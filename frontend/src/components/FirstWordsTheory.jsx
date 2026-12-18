// Trusted teaching examples only. Learner markup never enters this component.
export default function FirstWordsTheory() {
  return <section className="learning-panel first-words-theory" aria-labelledby="first-words-title">
    <div className="first-words-summary"><span className="zone-label">01 · УЗНАЙ</span>
      <h2 id="first-words-title">HTML даёт тексту смысл</h2>
      <p><code>p</code> — абзац. <code>div</code> — контейнер без особого смысла.</p>
    </div>
    <div className="tag-anatomy" aria-label="Пример абзаца из трёх частей">
      <div className="tag-part tag-part-open"><code>&lt;p&gt;</code><span>Открывающий тег</span></div>
      <div className="tag-part tag-part-content"><code>Привет!</code><span>Содержимое</span></div>
      <div className="tag-part tag-part-close"><code>&lt;/p&gt;</code><span>Закрывающий тег</span></div>
    </div>
    <p className="div-example"><code>&lt;div&gt;Заметки&lt;/div&gt;</code><span>Контейнер</span></p>
  </section>;
}
