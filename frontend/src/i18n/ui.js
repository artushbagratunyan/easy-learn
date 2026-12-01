// Static UI copy lives here. Server learning content is currently Russian and
// must not be silently presented as translated when more UI locales are added.
export const uiStrings = {
  ru: {
    home: "Главная",
    worlds: "Миры",
    howItWorks: "Как это работает",
    adventure: "Приключение",
    map: "Карта приключений",
    openMenu: "Открыть меню",
    closeMenu: "Закрыть меню",
    lightTheme: "Включить светлую тему",
    darkTheme: "Включить тёмную тему",
  },
};

export function ui(key, language = "ru") {
  return uiStrings[language]?.[key] ?? uiStrings.ru[key];
}
