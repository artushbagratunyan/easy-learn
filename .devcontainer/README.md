# Easy Learn с телефона — приватный Codespace

Ветка основана на v1.0.0; это персональный временный тестовый запуск, а не
публичный деплой. Все 29 миссий работают с обычным Django API и реальной SQLite.
Никаких fixtures, фиктивных зачётов, доступа к чужой БД или изменений main/dev.

1. Откройте [создание Codespace](https://github.com/codespaces/new?repo=1469191583&ref=feature%2Fmobile-codespaces-v1).
2. Выберите ветку `feature/mobile-codespaces-v1`, конфигурацию Easy Learn и
   минимальный доступный тип машины (2 cores). Нажмите Create codespace.
   Если мобильный браузер предлагает приложение, откройте веб-версию VS Code.
3. Дождитесь завершения первоначальной сборки контейнера и установки пакетов.
   Vite production build, все миграции и публикация 29 миссий запускаются
   автоматически из `postCreateCommand`. Серверы поднимаются при каждом запуске
   Codespace через `postStartCommand`.
4. В Ports (обычно нижняя панель VS Code) откройте 5173 / Easy Learn (private):
   нажмите значок браузера или скопируйте HTTPS URL. Порт должен быть **Private**.
   Авторизуйтесь под своим GitHub-аккаунтом при запросе.
5. Закончили? [Остановите Codespace](https://github.com/codespaces), чтобы
   не тратить compute-квоту. Удалять его необязательно; остановка сохраняет
   отдельную SQLite (guest progress тоже сохраняется для той же сессии браузера).
   Удаление Codespace удалит и её. Не делитесь ссылкой публично.

Если не запустилось, в терминале из корня:
```bash
bash .devcontainer/start.sh
```
При ошибке установки:
```bash
bash .devcontainer/setup.sh
bash .devcontainer/start.sh
```

Логи в `.wave30-qa/codespaces/{django,vite}.log`, база и секрет там же
(исключены из Git и недоступны по HTTP). Обновление или повторный запуск
не удаляет базу. Порт 8000 остаётся локальным; браузер использует только 5173.
Не переводите 5173 или 8000 в Public: этот режим не является production.
Платный сервер и домен не нужны, но Codespaces имеет месячную квоту
compute/storage и платные перерасходы при разрешённом биллинге.
Проверяйте личный баланс: https://github.com/settings/billing.

GitHub Docs: https://docs.github.com/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace
