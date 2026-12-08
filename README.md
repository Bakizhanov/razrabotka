# Lab 7 + Lab 8 — Полный объединённый проект

**Деректер қорымен байланыстыру + Валидация және қателерді өңдеу**

Проект выполняет **все** задания Lab 7 (главы 6, 7, 8) + Lab 8.

---

## Lab 7 — Что реализовано

| Глава | Технология              | Что сделано                                      | Маршруты                    |
|-------|-------------------------|--------------------------------------------------|-----------------------------|
| **6** | MongoDB + **Mongoose**  | Подключение, схемы, CRUD, Express, связи         | `/api/v1/auth`, `/api/v1/products` |
| **7** | **MySQL** (mysql2)      | Подключение, пул, сырые SQL (INSERT/SELECT/UPDATE/DELETE) | `/api/v1/mysql`             |
| **8** | **Sequelize**           | Модели, валидация, CRUD, связи hasMany/belongsTo | `/api/v1/sequelize`         |

---

## Lab 8 — Валидация и ошибки

Реализовано в **Mongoose-части** (основной API):

### Валидация
- Схемы Mongoose (`required`, `minlength`, `enum`, `match`...)
- `express-validator` на входящие запросы

### HTTP-коды (бизнес-ошибки)

| Код | Где используется |
|-----|------------------|
| 400 | Некорректный ID, отсутствующие поля |
| 401 | Нет/неверный токен, неверный пароль |
| 403 | Нет прав, деактивированный аккаунт |
| 404 | Товар / маршрут не найден |
| 409 | Дубликат email |
| 422 | Ошибки валидации |
| 429 | Слишком много запросов (rate-limit) |
| 500 | Непредвиденные ошибки |
| 503 | БД недоступна / демо-эндпоинт |

---

## Структура

```
src/
├── config/db.js              ← MongoDB
├── models/                   ← Mongoose (User, Product)
├── controllers/              ← auth + products (Mongoose)
├── routes/                   ← auth + products
├── middleware/               ← auth, validate, errorHandler
├── utils/                    ← AppError, catchAsync
├── mysql/                    ← Глава 7 (mysql2)
│   ├── db.js
│   ├── productController.js
│   └── routes.js
├── sequelize/                ← Глава 8
│   ├── db.js
│   ├── models/ (User, Product + связи)
│   ├── controllers/
│   └── routes.js
├── app.js
└── server.js
```

---

## Установка

```bash
cd lab7-8-project
npm install
cp .env.example .env
```

### Нужно для работы:
- **MongoDB** (для главы 6)
- **MySQL** (для глав 7 и 8)

Если MySQL нет — MongoDB-часть всё равно будет работать.

```bash
npm run dev
```

---

## Как показывать на защите

### 1. Глава 6 — Mongoose
```http
POST /api/v1/auth/register
POST /api/v1/auth/login
GET  /api/v1/products
POST /api/v1/products          (нужен Bearer token)
```

### 2. Глава 7 — чистый MySQL (mysql2)
```http
POST /api/v1/mysql/init        ← создаёт таблицу
POST /api/v1/mysql             ← INSERT
GET  /api/v1/mysql             ← SELECT
PATCH /api/v1/mysql/:id
DELETE /api/v1/mysql/:id
```

### 3. Глава 8 — Sequelize
```http
POST /api/v1/sequelize/sync                ← создаёт таблицы
POST /api/v1/sequelize/users               ← создать пользователя
POST /api/v1/sequelize/products            ← создать товар (нужен userId)
GET  /api/v1/sequelize/products            ← все товары + owner
GET  /api/v1/sequelize/users/:id/products  ← пользователь со всеми товарами (hasMany)
```

### 4. Lab 8 — ошибки
Покажи примеры 401, 403, 404, 409, 422 на `/api/v1/...` (mongoose-часть).

---

## Примеры тел запросов

**Регистрация (Mongoose):**
```json
{
  "name": "Айбек",
  "email": "aibek@test.com",
  "password": "123456"
}
```

**Товар (Mongoose):**
```json
{
  "title": "Ноутбук",
  "description": "Для учёбы",
  "price": 450000,
  "category": "electronics",
  "stock": 5
}
```

**Sequelize — пользователь:**
```json
{
  "name": "Айбек",
  "email": "aibek@seq.com",
  "password": "123456"
}
```

**Sequelize — товар:**
```json
{
  "title": "Книга",
  "description": "Учебник",
  "price": 5000,
  "category": "books",
  "stock": 10,
  "userId": 1
}
```

---

Удачи на защите!
