# FINAL-03 — единый пакет HTML-05/06/07 v1

Статус: **ВЕСЬ ПАКЕТ HTML-05/06/07 v1 ЯВНО УТВЕРЖДЁН COUnT**.
Новое решение заменяет прежнее «Пока не утверждаю; завершить HTML-04».
Подтверждение: [PR #42, решение владельца](https://github.com/artushbagratunyan/easy-learn/pull/42#issuecomment-8148720762)
и прямое поручение продолжить реализацию. Ниже сохранён утверждённый точный контракт.
Ручные PC/physical Android проверки текущей фазы: **NOT RUN (owner-deferred)**;
не запрашивать повторно и не считать PASS. Это не отменяет автоматический gate.
C-02 уже утвердил цели/граф; этот пакет задаёт точные материалы и рубрики.
HTML-04 уже реализована по принятому C-03. Публикация 05–07 разрешена после
наличия scoped validators, capability, материалов и успешных технических проверок.

## Общие правила трёх миссий

Все версии — 1, track html, lesson html-foundations, check_type html_structure.
32 KiB source / 64 KiB body, не больше 128 элементов, без исполнения/сети.
HTML5 tokenizer + strict parser: duplicate attrs, неизвестные теги/атрибуты,
неявные закрытия и browser repairs отклоняются. Комментарии/whitespace между
элементами игнорируются. Тексты — NFC + collapse Unicode whitespace, точные
слова/регистр/пунктуация; стандартные эквивалентные HTML entities допустимы.
Tag/attribute names case-insensitive. Эталон не отдельное поле публичного API.

## HTML-05 — Карточка исследователя

order 5, basic, prerequisite html-04. Цель — группировать связанные сведения
через div и закрывать теги в обратном порядке. Предварительно p/h2 и парные теги.

**Теория:** div — контейнер без собственного специального смысла. Он помогает
держать связанные элементы вместе. Если открыть контейнер перед заголовком,
закрыть его нужно после всех сведений. Внутри div остаются самостоятельные
заголовок и абзацы. Например: `<div><h2>Команда</h2><p>Два участника.</p></div>`.

**Starter:**
```html
<h2>Исследователь</h2>
<p>Имя: Мира</p>
<p>Роль: картограф</p>
```

**Инструкция:** собери одну карточку: добавь `<div>` перед h2 и `</div>` после
последнего p. Сохрани оба абзаца, заголовок и их порядок. Атрибуты не нужны.

**Hints:** 1. Все сведения относятся к одному исследователю — нужен общий
контейнер. 2. Открой div перед h2. 3. Закрой div после второго p; дочерние теги
закрываются раньше контейнера.

**Reference:**
```html
<div>
  <h2>Исследователь</h2>
  <p>Имя: Мира</p>
  <p>Роль: картограф</p>
</div>
```

**Рубрика:** ровно один корневой div без атрибутов. Непосредственные дети ровно
h2, p, p, каждый содержит только исходный текст и comments. Других элементов,
внешнего текста или вложенных контейнеров нет. Максимальная глубина fragment 4.
Feedback: syntax (закрытия/запреты), grouping (структура), text (точные строки).

**Positive:** reference; uppercase tags; whitespace/comments/entities; разный
отступ/перенос строк. **Negative:** starter; div только вокруг одной строки;
два div; div внутри p; h2/p в другом порядке; изменённый текст; потерянное
закрытие; атрибут class/style/event; лишний корневой текст; script/SVG/iframe.

**Preview/threat model:** отдельный attribute-free профиль div/h2/p в прежнем
пустом sandbox/CSP. Исходник никогда не становится trusted DOM. Скрипты,
атрибуты, URL и namespace не проходят validator и не становятся активными в preview.
Текст экранируется. **Accessibility:** цель и ошибки текстом, корректный h2,
keyboard/visible focus, без требования цвета/движения; hints по одной.

## HTML-06 — Семантический маяк

order 6, basic, prerequisite html-05. Цель — выбрать header/main/footer по
смыслу. Предварительно контейнер, h1/h2/p, ul/li.

**Теория:** header представляет страницу; main содержит её главное содержание;
footer завершает её. В этой странице нужен один main. Списки остаются внутри
области, к которой относятся. Семантические названия передают смысл, даже если
внешний вид похож на div. Пример: `<header><h1>Лагерь</h1></header>`.

**Starter:**
```html
<h1>Маяк острова</h1>
<h2>Выбери тропу</h2>
<ul>
  <li>Лесная тропа</li>
  <li>Береговая тропа</li>
  <li>Горная тропа</li>
</ul>
<p>До встречи у маяка!</p>
```

**Инструкция:** оберни h1 в header, h2 вместе с ul — в один main, последний
p — в footer. Сохрани исходные тексты и порядок трёх троп, не добавляй атрибутов.

**Hints:** 1. Вводная часть, главное содержание и прощание — три разные области.
2. header содержит h1; main — h2 и весь ul. 3. footer содержит последний p;
header, main, footer должны быть соседями, не вложенными друг в друга.

**Reference:**
```html
<header><h1>Маяк острова</h1></header>
<main>
  <h2>Выбери тропу</h2>
  <ul><li>Лесная тропа</li><li>Береговая тропа</li><li>Горная тропа</li></ul>
</main>
<footer><p>До встречи у маяка!</p></footer>
```

**Рубрика:** три корня строго header/main/footer; header → один h1;
main → h2 затем ul; ul → ровно три li с исходными текстами/порядком;
footer → один p. Листовые элементы содержат только текст/comments. Атрибуты
запрещены, explicit closing, fragment depth ≤4. Feedback: syntax, landmarks, text.

**Positive:** reference; uppercase, whitespace/comments/entities. **Negative:**
starter; div вместо main; два main; footer внутри header; ul снаружи main;
li вне списка; два/четыре li или другой порядок; неверный текст; незакрытый li;
все неизвестные attrs/активные теги/namespace/external resources.

**Preview/threat model:** scoped attribute-free header/main/footer/h1/h2/p/ul/li;
пустой sandbox и прежняя CSP. Никакого learner HTML в trusted DOM, навигации,
форм или исполнения. **Accessibility:** смысловые области/один main, порядок
заголовков, текст ошибок и управление с клавиатуры; reduced motion.

## HTML-07 — База исследователя

order 7, advanced; prerequisites html-01,02,03,04,05,06. Цель — собрать полный
HTML-документ из уже освоенных элементов. Новые concepts только оболочка:
doctype/html/head/body/title/meta charset; CSS/JS/forms не требуются.

**Теория:** doctype выбирает HTML5. html объединяет head с настройками и body
с видимой страницей. title — название вкладки, meta charset="utf-8" задаёт
кодировку. title не заменяет h1. Видимое содержимое помещается в body.
Оболочка уже дана, теперь собери знакомые области/карточку/карту внутри body.

**Starter:**
```html
<!doctype html>
<html lang="ru">
  <head><meta charset="utf-8"><title>База исследователя</title></head>
  <body><p>Здесь будет база.</p></body>
</html>
```

**Инструкция:** сохрани оболочку, lang, charset и title. Замени заглушку body
тремя соседними областями. header содержит h1 «База исследователя». main содержит
по порядку: h2 «Снаряжение»; p «Всё готово к путешествию.»; ul с li «Карта» и
«Фонарь»; карточку div из HTML-05; ссылку и карту из HTML-04 с прежними точными
href/src/alt. footer содержит p «До встречи на острове!». Не добавляй другие
элементы, атрибуты, файлы или код. Точные строки перечислены в инструкции.

**Hints:** 1. head содержит настройки, видимая страница — в body.
2. Сначала собери header/main/footer; затем наполни main знакомыми блоками.
3. В main идут h2, p, ul, div, a, img; используй карточку и адреса из прошлых миссий.

**Reference:**
```html
<!doctype html>
<html lang="ru">
<head><meta charset="utf-8"><title>База исследователя</title></head>
<body>
  <header><h1>База исследователя</h1></header>
  <main>
    <h2>Снаряжение</h2>
    <p>Всё готово к путешествию.</p>
    <ul><li>Карта</li><li>Фонарь</li></ul>
    <div><h2>Исследователь</h2><p>Имя: Мира</p><p>Роль: картограф</p></div>
    <a href="/worlds/html">Открыть HTML Island</a>
    <img src="/learning-assets/html-04/island-map-v1.svg" alt="Карта острова: тропа от берега к маяку.">
  </main>
  <footer><p>До встречи на острове!</p></footer>
</body>
</html>
```

**Строгая рубрика:** один HTML5 doctype без public/system ID; один явный html
с единственным lang="ru"; head затем body. head содержит meta charset utf-8
(значение charset case-insensitive) и title с точным текстом. body содержит
три области reference. В main ровно h2,p,ul,div,a,img с указанной структурой и
текстами; div полностью совпадает с HTML-05; a/img — с принятой HTML-04.
Все закрытия явные, кроме void meta/img. Только html lang, meta charset,
a href, img src/alt разрешены; остальные attrs запрещены. Комментарии/пробелы
между nodes допустимы; никакого другого текста снаружи document/regions.
Document depth ≤8, элементов ≤128. Feedback: syntax, document, landmarks,
grouping, text, link, image, alt. Проверки безопасности предшествуют зачёту.

**Positive:** reference; case-insensitive tag/attribute names/doctype и charset;
одинарные/двойные/HTML5 допустимые unquoted values; attributes order;
whitespace/comments/entities/NFC; `<meta ... />`/`<img ... />`.
**Negative:** starter; fragment вместо document; missing/legacy/system doctype;
неявные html/head/body/end tags; missing/дубли meta/title; title в body;
неверный lang/charset/title; два main; лишние root/head/body nodes; неверный
список/карточка/тексты/порядок; все HTML-04 forbidden URLs/attrs/duplicate cases;
script/style/link/base/iframe/form/SVG/MathML/unknown tags; depth/tokens/bytes limits.

**Document preview strategy:** отдельный document profile. Без DOMParser,
innerHTML или исполнения исходника в приложении. Ограниченный tokenizer строит
typed tree; из body синтезируются только разрешённые attribute-free элементы
в прежнем пустом iframe с неизменённой CSP. head/title/оболочка не выполняются;
title может показываться экранированным текстом. Learner a/img не становятся
активными в iframe или trusted DOM. Карта/адрес — отдельная фиксированная
схематическая карточка из C-03; только approved src/href/alt. Это явно подписанный
ограниченный preview, не произвольный браузерный document renderer.

**Threat model:** document/fragment confusion; parser repair; head injection/
base navigation; namespace mixing; event/style attrs; image tracking/URL
exfiltration; unsafe alt; excessive nesting. Меры: отдельный строгий document
validator, scoped typed preview, unknown tokens/attrs fail closed, fixed asset
manifest, no server fetch и no learner-controlled URL sinks. Проверяются
parent access, popups/downloads/top navigation и network events.

**Accessibility:** сохранены семантические области/один main и заголовки;
title и h1 не путаются; alt карты осмысленный; link name назван. Длинный документ
проверяется на узком экране и с Android keyboard: доступность textarea/check,
прокрутка, feedback/focus, обе темы/reduced motion. Прежний Android PASS шести
миссий не распространяется на новые 05–07.

## Одно решение владельца

Владелец утвердил весь пакет HTML-05/v1, HTML-06/v1, HTML-07/v1, включая reference,
строгие рубрики, test-case families и отдельный document preview. Implementation/
publication разрешены в существующей feature/final-sprint-03; новые PR, merge и
release не разрешены. Новые assets кроме принятой
CC0-схемы HTML-04 не требуются. Остальные лицензии/историческое авторство не меняются.
