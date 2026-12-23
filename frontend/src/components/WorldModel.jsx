// Hand-drawn vector models. Each world has the same axonometric base but
// expresses a different programming concept in its architecture.
// No opaque background or raster mask: the silhouettes work on any surface.
export default function WorldModel({ slug }) {
  return <svg className={'world-model model-' + slug} viewBox="0 0 220 178"
    fill="none" aria-hidden="true" focusable="false">
    <g className="model-shadow">
      <path d="m18 129 91-47 94 47-94 45z" />
    </g>
    <g strokeLinejoin="round" strokeLinecap="round">
      <path className="model-side" d="m18 113 91 44 93-44v14l-93 44-91-44z"/>
      <path className="model-depth" d="M109 157v14l93-44v-14z"/>
      <path className="model-top" d="m18 113 91-44 93 44-93 44z"/>
      <path className="model-wire" d="m34 113 75-36 75 36-75 36z M43 108l75 36M59 101l75 36M75 93l75 36M94 84l75 36M51 129l75-36M70 138l75-36"/>
      <path className="model-accent" d="m21 119 21 10v5l-21-10z M179 132l20-10v4l-20 10z"/>
      {slug === 'html' && <>
        {/* A page grows from a structural frame: semantic HTML. */}
        <path className="model-depth" d="m50 101 0-58 16-8 0 58 66 32-16 8z"/>
        <path className="model-frame" d="M50 43 116 75v58l-66-32z"/>
        <path className="model-top" d="m50 43 16-8 66 32-16 8z"/>
        <path className="model-paper" d="m61 60 44 21v37L61 97z"/>
        <path className="model-detail" d="m66 85 8-5-8-13m29 31-8-13 8-5m-10 2-7 20"/>
        <path className="model-side" d="M123 49 155 33l25 12-32 16zM123 49v61l25 13V61z"/>
        <path className="model-frame" d="M148 61 180 45v61l-32 17z"/>
        <path className="model-detail" d="m156 72 16-8m-16 16 16-8m-16 16 10-5"/>
        <path className="model-accent" d="m77 121 32 16 15-7-32-16z"/>
      </>}
      {slug === 'css' && <>
        {/* Independent layers, offsets and swatches: CSS composition. */}
        <path className="model-depth" d="m53 101 57-28 57 28v9l-57 29-57-29z"/>
        <path className="model-frame" d="m53 101 57-28 57 28-57 28z"/>
        <path className="model-side" d="m40 80 69-34 69 34v12l-69 34-69-34z"/>
        <path className="model-paper" d="m40 80 69-34 69 34-69 34z"/>
        <path className="model-accent" d="m60 80 27-13 25 12-27 13z"/>
        <path className="model-detail" d="m114 64 38 19m-47-8 31 15m-35 12 10-5"/>
        <path className="model-depth" d="m68 47 58-28 43 21v9l-58 29-43-22z"/>
        <path className="model-frame" d="m68 47 58-28 43 21-58 29z"/>
        <path className="model-paper" d="m85 47 13-7 26 13-13 7z"/>
        <path className="model-accent" d="m107 36 13-6 26 13-13 6z"/>
        <path className="model-detail" d="M54 74v-9m108-9V45M110 104v8"/>
      </>}
      {slug === 'javascript' && <>
        {/* A small switchyard: input, function, output. */}
        <path className="model-side" d="m41 104 35-18 32 16v17l-32 16-35-17z"/>
        <path className="model-frame" d="m41 104 35-18 32 16-32 17z"/>
        <path className="model-paper" d="m53 104 23-11 21 10-21 11z"/>
        <path className="model-depth" d="m98 75 43-21 43 21v27l-43 21-43-21z"/>
        <path className="model-frame" d="m98 75 43-21 43 21-43 21z"/>
        <path className="model-accent" d="m113 75 28-14 29 14-29 15z"/>
        <path className="model-accent" d="m136 17 11 5-13 24 14-1-22 26 6-21-11-5z"/>
        <path className="model-detail" d="M55 68 76 58l19 10M76 58V43m0 43V73l21 10M108 115l22 11 24-12"/>
        <path className="model-accent" d="m47 67 8-4 8 4-8 4z m22-24 7-4 8 4-8 4z m80 82 8-4 8 4-8 4z"/>
        <path className="model-detail" d="m105 90 24 12m20 12 28-14"/>
      </>}
      {slug === 'python' && <>
        {/* A console and modular blocks: readable instructions, real output. */}
        <path className="model-depth" d="M39 90V42l15-7 76 37v48l-15 7z"/>
        <path className="model-frame" d="M39 42 115 79v48L39 90z"/>
        <path className="model-top" d="m39 42 15-7 76 37-15 7z"/>
        <path className="model-paper" d="m47 53 60 29v32L47 85z"/>
        <path className="model-detail" d="m55 62 12 13-12 1m17 7 20 10"/>
        <path className="model-side" d="m131 104 25-12 26 12v15l-26 13-25-13z"/>
        <path className="model-frame" d="m131 104 25-12 26 12-26 13z"/>
        <path className="model-depth" d="m144 76 25-12 24 12v19l-24 12-25-12z"/>
        <path className="model-accent" d="m144 76 25-12 24 12-24 12z"/>
        <path className="model-detail" d="m151 104 6-3 6 3-6 3zM169 91v9m-43 8-12 6"/>
      </>}
    </g>
  </svg>;
}
