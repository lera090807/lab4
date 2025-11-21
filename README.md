# VH cosmetics

Информационная система: VH cosmetics

## Технологии

- Frontend: React, Vite, Tailwind CSS
- Backend: Express.js, Node.js
- База данных: PostgreSQL

## Установка

1. Установить зависимости:
```bash
npm install
```

2. Создать файл `.env` в корне проекта (см. `.env.example`):
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_username
DB_PASSWORD=your_password
JWT_SECRET=your_secret_key_here
PORT=3001
CLIENT_URL=http://localhost:5173
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

3. Запустить сервер:
```bash
npm run server
```

4. Запустить фронтенд (в другом терминале):
```bash
npm run dev
```

## Функциональность

- Регистрация и авторизация
- Восстановление пароля
- Каталог товаров с фильтрацией
- Корзина
- Оформление заказов
- Отзывы на товары (1 отзыв на 1 товар от пользователя, можно редактировать)
- Личный кабинет (редактирование данных, смена пароля, просмотр заказов)
- Админ-панель (управление товарами и заказами)
- Темная и светлая тема
