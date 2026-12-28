# DemoCapsule

Чтобы показать веб-приложение, обычно приходится держать сервер и заводить тестовые аккаунты. DemoCapsule собирает интерфейс React + Vite в статическое демо и выполняет REST-операции в браузере.

[Попробовать демо](https://monktelegramov.github.io/democapsule/) · [Доска задач](https://monktelegramov.github.io/democapsule/kanban/) · [3D-конфигуратор](https://monktelegramov.github.io/democapsule/supercar-store/) · [English](README.md)

![Остановка тестового API и сохранение заказа в браузере](docs/showcase.gif)

## Быстрый запуск

Нужен Node 24 LTS. Пакет устанавливается из релиза GitHub.

```sh
npm install -D https://github.com/monktelegramov/democapsule/releases/download/v0.1.0/democapsule-0.1.0.tgz
npx democapsule demo
```

Откройте адрес из терминала. Для второго примера выполните `npx democapsule demo supercar-store -p 4174`. Смените цвет машины, выберите диски, оформите тестовый заказ и обновите страницу. Подтверждение хранится в IndexedDB. Кнопка **Controls** открывает выбор набора данных, роли, задержки и ошибки 503. **Reset demo** возвращает выбранное начальное состояние.

## Свой проект

В корне доверенного проекта с установленными React и Vite выполните команды ниже. Сначала посмотрите diff. Флаг `--write` создаёт только новый файл конфигурации.

```sh
npx playwright@1.66.1 install chromium
npx democapsule doctor
npx democapsule init
npx democapsule init --write
```

Замените пример полей в `democapsule.json` на свою схему. Для импорта OpenAPI 3 вместо последней команды используйте `npx democapsule init --openapi api.yaml --write`. [Примеры схем и запросов](docs/configuration.md).

```sh
npx democapsule preview
# После остановки локального просмотра
npx democapsule build
npx democapsule verify
npx democapsule export
```

Загрузите содержимое `.democapsule/dist` или распакуйте `.democapsule/demo.zip` на отдельный статический HTTPS-хост. Файлы в этой папке при пересборке заменяются. Обычная сборка проекта остаётся на месте.

Поддерживаются простые JSON-коллекции с id, запросы от корня сайта и одна точка входа. Приложения с SSR, GraphQL, сложной авторизацией, нестандартными плагинами Vite или серверной логикой требуют адаптации. Файлы .env, public и пользовательский конфиг Vite отключены. Используйте синтетические данные. Проверка не гарантирует обнаружение всех утечек. [Границы защиты](SECURITY.md) · [Видео](https://monktelegramov.github.io/democapsule/showcase.mp4) · [Результат проверки](docs/verification.json) · [MIT](LICENSE)
