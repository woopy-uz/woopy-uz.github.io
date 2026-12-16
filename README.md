# Woopy Papi — Онлайн-бутик детской ортопедической обуви

Двуязычный (RU / UZ Latin) интернет-магазин турецкой детской ортопедической обуви **Woopy & Papi** с прямым переходом в Instagram Direct (`@woopy.uz`), размерами `18–39 EU`, разделом «Колготки и носки», системой скидок, интерактивной карточкой товара, 3D-интро и защищённой админ-панелью.

## Локальный запуск

```bash
npm install
npm run build
npm start
```

Сайт откроется на `http://127.0.0.1:3001`.

## Хостинг на GitHub Pages (витрина онлайн бесплатно)

В репозитории настроен автоматический деплой через [deploy-pages.yml](.github/workflows/deploy-pages.yml):
1. После `git push` в ветку `main` откройте на GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Через ~1 минуту витрина откроется по адресу `https://<ваш-ник>.github.io/<название-репозитория>/`.

### Как обновлять товары на GitHub Pages из локальной админки
Если вы добавили/отредактировали товары, скидки или фото в локальной админке (`data/woopy.db`), выполните:
```bash
npm run export:static
git add public/static-data/catalog.json public/uploads
git commit -m "Update catalog"
git push
```
GitHub Actions автоматически пересоберёт и обновит сайт.

## Полный хостинг с онлайн-админкой (Render)

Для работы онлайн-админки и загрузки фото 24/7 в корне добавлен [render.yaml](render.yaml):
1. Откройте [dashboard.render.com](https://dashboard.render.com) → **New + → Blueprint**.
2. Выберите этот GitHub-репозиторий.
3. Задайте секретные переменные окружения `ADMIN_PASSWORD` и `ADMIN_PATH` (например, `/wp-vault-...`) — `SESSION_SECRET` сгенерируется автоматически.
