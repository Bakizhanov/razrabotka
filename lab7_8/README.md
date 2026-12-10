# MovieManager · 7–8-зертханалық жұмыстар

MovieManager — фильмдер каталогын басқаруға арналған Node.js және Express жобасы. MySQL пайдаланушыларды, профильдерді, фильмдер мен жанрларды сақтайды. MongoDB көрермендердің бағалары мен пікірлерін сақтайды. API сұраудағы деректерді тексеріп, қате болса, себебін JSON түрінде қайтарады.

## Іске қосу

1. Компьютерге Node.js пен npm орнатыңыз. MySQL және MongoDB қызметтерін іске қосыңыз.
2. Репозиторийді көшіріп, тәуелділіктерді орнатыңыз.

   ```sh
   git clone https://github.com/Bakizhanov/razrabotka.git
   cd razrabotka/lab7_8
   npm ci
   ```

3. MySQL консолінде `CREATE DATABASE IF NOT EXISTS moviemanager;` командасын орындаңыз. Сервер іске қосылғанда Sequelize осы қорда кестелерді жасайды.
4. Жоба түбірінде `.env` файлын жасаңыз. Үлгідегі MySQL пайдаланушысы мен құпиясөзін өз деректеріңізге ауыстырыңыз. `ADMIN_KEY` және `USER_KEY` үшін екі бөлек кілт таңдаңыз.

   ```dotenv
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_DATABASE=moviemanager
   MYSQL_USER=root
   MYSQL_PASSWORD=your_mysql_password
   MONGO_URL=mongodb://127.0.0.1:27017
   MONGO_DB=moviemanager
   ADMIN_KEY=your_local_admin_key
   USER_KEY=your_local_user_key
   PORT=3000
   ```

5. Жоба қалтасында `npm start` командасын орындаңыз. Екі дерекқорға да қосылса, сервер `{"mysql":true,"mongo":true,"status":"OK"}` деп жауап береді. [Қосылымды тексеру](http://localhost:3000/api/health)

## API-ді пайдалану

- Фильмдер тізімін көру үшін браузерде [фильмдер каталогын](http://localhost:3000/api/movies) ашыңыз.
- Фильм қосу үшін алдымен `POST /api/users` арқылы пайдаланушы жасаңыз (`name`, `email`, `bio`). Содан кейін `POST /api/movies` сұрауында `title`, `releaseYear` және алынған `UserId` мәнін жіберіңіз. Екі сұрауда да `x-api-key` тақырыбына `ADMIN_KEY` мәнін қойыңыз.
- Пікір қалдыру үшін `POST /api/movies/:id/reviews` жолындағы `:id` орнына фильм нөмірін қойыңыз. `x-api-key` тақырыбына `USER_KEY` мәнін, ал JSON денесіне `author`, `rating` (1–5) және `comment` өрістерін енгізіңіз.

Дерекқорда жазба қосу, оқу, өзгерту және жою мысалдарын бөлек орындауға болады. MySQL үшін `npm run mysql-demo`, MongoDB үшін `npm run mongo-demo` командасын қолданыңыз.
