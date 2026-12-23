// Hand-drawn vector models. Each world has the same axonometric base but
// expresses a different programming concept in its architecture.
// No opaque background or raster mask: the silhouettes work on any surface.
// The four recognizable, locally bundled language marks are inset into their
// model's display surface. The affine transform follows the front face.
const marks = { html:'html5', css:'css3', javascript:'javascript', python:'python' };
function LanguageMark({ slug, x, y, width, height, transform }) {
  return <image className="language-mark" href={'/adventure/marks/' + marks[slug] + '.svg'}
    x={x} y={y} width={width} height={height} transform={transform} />;
}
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
        <path className="model-paper" d="M55 52 111 79v48L55 100z"/>
        <LanguageMark slug="html" x={6} y={1} width={44} height={44} transform="matrix(1 .482 0 1 55 52)"/>
        <path className="model-side" d="M123 49 155 33l25 12-32 16zM123 49v61l25 13V61z"/>
        <path className="model-frame" d="M148 61 180 45v61l-32 17z"/>
        <path className="model-detail" d="m156 72 16-8m-16 16 16-8m-16 16 10-5"/>
        <path className="model-accent" d="m77 121 32 16 15-7-32-16z"/>
      </>}
      {slug === 'css' && <>
        {/* A CSS display stands on two overlapping layout layers. */}
        <path className="model-depth" d="m53 101 57-28 57 28v9l-57 29-57-29z"/>
        <path className="model-frame" d="m53 101 57-28 57 28-57 28z"/>
        <path className="model-side" d="m40 80 69-34 69 34v12l-69 34-69-34z"/>
        <path className="model-paper" d="m40 80 69-34 69 34-69 34z"/>
        <path className="model-accent" d="m60 80 27-13 25 12-27 13z"/>
        <path className="model-detail" d="m114 64 38 19m-47-8 31 15m-35 12 10-5"/>
        <path className="model-depth" d="M70 15 82 9 148 41v55l-12 6V47z"/>
        <path className="model-top" d="M70 15 82 9 148 41 136 47z"/>
        <path className="model-frame" d="M70 15 136 47v55L70 70z"/>
        <path className="model-paper" d="M75 23 131 50v44L75 67z"/>
        <LanguageMark slug="css" x={6} y={0} width={44} height={44} transform="matrix(1 .482 0 1 75 23)"/>
        <path className="model-detail" d="M54 74v-9M110 104v8"/>
      </>}
      {slug === 'javascript' && <>
        {/* A small switchyard: input, function, output. */}
        <path className="model-side" d="m41 104 35-18 32 16v17l-32 16-35-17z"/>
        <path className="model-frame" d="m41 104 35-18 32 16-32 17z"/>
        <path className="model-paper" d="m53 104 23-11 21 10-21 11z"/>
        <path className="model-depth" d="m98 75 43-21 43 21v27l-43 21-43-21z"/>
        <path className="model-frame" d="m98 75 43-21 43 21-43 21z"/>
        <path className="model-accent" d="m113 75 28-14 29 14-29 15z"/>

        <path className="model-detail" d="M55 68 76 58l19 10M76 58V43m0 43V73l21 10M108 115l22 11 24-12"/>
        <path className="model-accent" d="m47 67 8-4 8 4-8 4z m22-24 7-4 8 4-8 4z m80 82 8-4 8 4-8 4z"/>
        <path className="model-detail" d="m105 90 24 12m20 12 28-14"/>
        <path className="model-depth" d="M108 19 119 14 180 43v58l-11 5V48z"/>
        <path className="model-top" d="M108 19 119 14 180 43 169 48z"/>
        <path className="model-frame" d="M108 19 169 48v58l-61-29z"/>
        <path className="model-paper" d="M113 25 164 49v51l-51-24z"/>
        <LanguageMark slug="javascript" x={1} y={1} width={49} height={49} transform="matrix(1 .471 0 1 113 25)"/>
      </>}
      {slug === 'python' && <>
        {/* A console and modular blocks: readable instructions, real output. */}
        <path className="model-depth" d="M39 90V26l15-7 76 37v64l-15 7z"/>
        <path className="model-frame" d="M39 26 115 63v64L39 90z"/>
        <path className="model-top" d="M39 26 54 19 130 56 115 63z"/>
        <path className="model-paper" d="M44 33 109 65v54L44 87z"/>
        <LanguageMark slug="python" x={6.5} y={1} width={52} height={52} transform="matrix(1 .492 0 1 44 33)"/>
        <path className="model-side" d="m131 104 25-12 26 12v15l-26 13-25-13z"/>
        <path className="model-frame" d="m131 104 25-12 26 12-26 13z"/>
        <path className="model-depth" d="m144 76 25-12 24 12v19l-24 12-25-12z"/>
        <path className="model-accent" d="m144 76 25-12 24 12-24 12z"/>
        <path className="model-detail" d="m151 104 6-3 6 3-6 3zM169 91v9m-43 8-12 6"/>
      </>}
    </g>
  </svg>;
}
