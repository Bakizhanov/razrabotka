# Ожидаемые результаты Postman

Не результаты фактического запуска.

| № | Запрос | Статус |
|---|---|---|
| 1 | POST {{baseUrl}}/api/register — Регистрация customer | 201 |
| 2 | POST {{baseUrl}}/api/register — Неверный email | 400 |
| 3 | POST {{baseUrl}}/api/register — Повторный email | 409 |
| 4 | POST {{baseUrl}}/api/register — Попытка назначить admin | 403 |
| 5 | POST {{baseUrl}}/api/login — Вход customer | 200 |
| 6 | POST {{baseUrl}}/api/login — Неверный пароль | 401 |
| 7 | GET {{baseUrl}}/api/profile — Профиль без токена | 401 |
| 8 | GET {{baseUrl}}/api/profile — Профиль customer | 200 |
| 9 | GET {{baseUrl}}/api/products — Открытый каталог | 200 |
| 10 | POST {{baseUrl}}/api/products — Customer добавляет товар | 403 |
| 11 | POST {{baseUrl}}/api/login — Вход admin | 200 |
| 12 | POST {{baseUrl}}/api/products — Admin добавляет товар | 201 |
| 13 | PUT {{baseUrl}}/api/products/{{productId}} — Admin изменяет товар | 200 |
| 14 | POST {{baseUrl}}/api/products — Неверная цена | 400 |
| 15 | PUT {{baseUrl}}/api/products/{{productId}} — Customer изменяет товар | 403 |
| 16 | DELETE {{baseUrl}}/api/products/{{productId}} — Customer удаляет товар | 403 |
| 17 | DELETE {{baseUrl}}/api/products/{{productId}} — Admin удаляет товар | 200 |
| 18 | DELETE {{baseUrl}}/api/products/{{productId}} — Удалённый товар | 404 |
| 19 | DELETE {{baseUrl}}/api/products/abc — Неверный ID | 400 |
| 20 | GET {{baseUrl}}/api/profile — Невалидный JWT | 401 |