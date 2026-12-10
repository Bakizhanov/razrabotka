require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const { Sequelize, DataTypes, ValidationError, UniqueConstraintError } = require('sequelize');
const { rateLimit } = require('express-rate-limit');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const sequelize = new Sequelize(
  process.env.MYSQL_DATABASE || 'moviemanager',
  process.env.MYSQL_USER || 'root',
  process.env.MYSQL_PASSWORD || '',
  { host: process.env.MYSQL_HOST || '127.0.0.1', port: Number(process.env.MYSQL_PORT || 3306), dialect: 'mysql', logging: false }
);

// SQL-модели: One-to-One, One-to-Many, Many-to-Many
const User = sequelize.define('User', {
  name: { type: DataTypes.STRING(80), allowNull: false, validate: { notEmpty: true, len: [2, 80] } },
  email: { type: DataTypes.STRING(120), allowNull: false, unique: true, validate: { isEmail: true, notEmpty: true } }
});
const Profile = sequelize.define('Profile', {
  bio: { type: DataTypes.STRING(300), allowNull: false, validate: { notEmpty: true, len: [3, 300] } }
});
const Movie = sequelize.define('Movie', {
  title: { type: DataTypes.STRING(150), allowNull: false, validate: { notEmpty: true, len: [2, 150] } },
  releaseYear: { type: DataTypes.INTEGER, allowNull: false, validate: { isInt: true, min: 1888, max: 2100 } }
});
const Genre = sequelize.define('Genre', {
  name: { type: DataTypes.STRING(60), allowNull: false, unique: true, validate: { notEmpty: true, len: [2, 60] } }
});
User.hasOne(Profile, { onDelete: 'CASCADE' });
Profile.belongsTo(User);
User.hasMany(Movie, { foreignKey: { allowNull: false }, onDelete: 'CASCADE' });
Movie.belongsTo(User);
Movie.belongsToMany(Genre, { through: 'MovieGenres' });
Genre.belongsToMany(Movie, { through: 'MovieGenres' });

// MongoDB: схема, модель, встроенная валидация Mongoose
const reviewSchema = new mongoose.Schema({
  movieId: { type: Number, required: true, min: 1 },
  author: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true, minlength: 3, maxlength: 500 }
}, { timestamps: true });
const Review = mongoose.model('Review', reviewSchema);

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const isId = id => /^[1-9]\d*$/.test(String(id)) && Number.isSafeInteger(Number(id));
function requireId(req, res, next) {
  if (!isId(req.params.id)) return next(new ApiError(400, 'Некорректный ID: нужен положительный integer'));
  next();
}
function auth(requiredRole = 'user') {
  return (req, res, next) => {
    const key = req.header('x-api-key');
    if (!key || (key !== process.env.ADMIN_KEY && key !== process.env.USER_KEY))
      return next(new ApiError(401, 'Укажите корректный x-api-key'));
    const role = key === process.env.ADMIN_KEY ? 'admin' : 'user';
    if (requiredRole === 'admin' && role !== 'admin')
      return next(new ApiError(403, 'Недостаточно прав: требуется admin'));
    req.role = role;
    next();
  };
}

app.use(express.json());
app.use(rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ error: '429 Too Many Requests: более 30 запросов за минуту' })
}));
app.get('/', (req, res) => res.json({ project: 'MovieManager Lab 7+8', routes: ['/api/health', '/api/users', '/api/genres', '/api/movies', '/api/movies/:id/reviews'] }));
app.get('/api/health', asyncRoute(async (req, res) => {
  const mysql = await sequelize.authenticate().then(() => true).catch(() => false);
  const mongo = mongoose.connection.readyState === 1;
  res.status(mysql && mongo ? 200 : 503).json({ mysql, mongo, status: mysql && mongo ? 'OK' : 'Service Unavailable' });
}));

app.post('/api/users', auth('admin'), asyncRoute(async (req, res) => {
  const { name, email, bio } = req.body || {};
  if (typeof name !== 'string' || typeof email !== 'string' || typeof bio !== 'string')
    throw new ApiError(422, 'name, email, bio обязательны и должны быть строками');
  const user = await sequelize.transaction(async transaction => {
    const created = await User.create({ name, email }, { transaction });
    await Profile.create({ bio, UserId: created.id }, { transaction });
    return created;
  });
  res.status(201).json(await User.findByPk(user.id, { include: Profile }));
}));
app.get('/api/users', asyncRoute(async (req, res) => res.json(await User.findAll({ include: Profile }))));
app.delete('/api/users/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        status: 400,
        error: 'Некорректный ID пользователя'
      });
    }

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({
        status: 404,
        error: 'Пользователь не найден'
      });
    }

    await user.destroy();

    res.status(200).json({
      status: 200,
      message: 'Пользователь успешно удалён',
      deletedId: id
    });

  } catch (error) {
    next(error);
  }
});
app.post('/api/genres', auth('admin'), asyncRoute(async (req, res) => {
  if (typeof req.body?.name !== 'string') throw new ApiError(422, 'name должен быть строкой');
  res.status(201).json(await Genre.create({ name: req.body.name }));
}));
app.get('/api/genres', asyncRoute(async (req, res) => res.json(await Genre.findAll())));

function validateMovieInput(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'Тело запроса должно быть JSON-объектом');
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string') throw new ApiError(422, 'title должен быть строкой');
  }
  if (!partial || body.releaseYear !== undefined) {
    if (!Number.isInteger(body.releaseYear)) throw new ApiError(422, 'releaseYear должен быть целым числом');
  }
  if (!partial || body.UserId !== undefined) {
    if (!Number.isSafeInteger(body.UserId) || body.UserId < 1) throw new ApiError(422, 'UserId должен быть положительным целым числом');
  }
  if (body.genreIds !== undefined && (!Array.isArray(body.genreIds) || !body.genreIds.every(x => Number.isSafeInteger(x) && x > 0)))
    throw new ApiError(422, 'genreIds — массив положительных чисел');
}
async function checkRelations(body) {
  if (body.UserId !== undefined && !await User.findByPk(body.UserId)) throw new ApiError(422, 'UserId не существует');
  if (body.genreIds !== undefined) {
    const genres = await Genre.findAll({ where: { id: body.genreIds } });
    if (new Set(genres.map(x => x.id)).size !== new Set(body.genreIds).size) throw new ApiError(422, 'Некоторые genreIds не существуют');
    return genres;
  }
}
app.post('/api/movies', auth('admin'), asyncRoute(async (req, res) => {
  validateMovieInput(req.body);
  const genres = await checkRelations(req.body);
  const movie = await sequelize.transaction(async transaction => {
    const created = await Movie.create({ title: req.body.title, releaseYear: req.body.releaseYear, UserId: req.body.UserId }, { transaction });
    if (genres) await created.setGenres(genres, { transaction });
    return created;
  });
  res.status(201).json(await Movie.findByPk(movie.id, { include: [User, Genre] }));
}));
app.get('/api/movies', asyncRoute(async (req, res) => res.json(await Movie.findAll({ include: [User, Genre] }))));
app.get('/api/movies/:id', requireId, asyncRoute(async (req, res) => {
  const movie = await Movie.findByPk(req.params.id, { include: [User, Genre] });
  if (!movie) throw new ApiError(404, 'Фильм не найден');
  res.json(movie);
}));
app.patch('/api/movies/:id', auth('admin'), requireId, asyncRoute(async (req, res) => {
  validateMovieInput(req.body, true);
  const genres = await checkRelations(req.body);
  const movie = await Movie.findByPk(req.params.id);
  if (!movie) throw new ApiError(404, 'Фильм не найден');
  await sequelize.transaction(async transaction => {
    const update = {};
    for (const key of ['title', 'releaseYear', 'UserId']) if (req.body[key] !== undefined) update[key] = req.body[key];
    await movie.update(update, { transaction });
    if (genres) await movie.setGenres(genres, { transaction });
  });
  res.json(await Movie.findByPk(movie.id, { include: [User, Genre] }));
}));
app.delete('/api/movies/:id', auth('admin'), requireId, asyncRoute(async (req, res) => {
  const movie = await Movie.findByPk(req.params.id);
  if (!movie) throw new ApiError(404, 'Фильм не найден');
  if (mongoose.connection.readyState !== 1) throw new ApiError(503, 'MongoDB недоступна, удаление отменено');
  // В учебном проекте отзывы удаляются до фильма. Это НЕ атомарная транзакция между двумя БД.
  await Review.deleteMany({ movieId: movie.id });
  await movie.destroy();
  res.json({ message: 'Фильм и его отзывы удалены' });
}));
app.post('/api/movies/:id/reviews', auth(), requireId, asyncRoute(async (req, res) => {
  if (!await Movie.findByPk(req.params.id)) throw new ApiError(404, 'Фильм не найден');
  if (mongoose.connection.readyState !== 1) throw new ApiError(503, 'MongoDB недоступна');
  const { author, rating, comment } = req.body || {};
  if (typeof author !== 'string' || typeof comment !== 'string' || typeof rating !== 'number')
    throw new ApiError(422, 'author, comment — строки; rating — число от 1 до 5');
  res.status(201).json(await Review.create({ movieId: Number(req.params.id), author, rating, comment }));
}));
app.get('/api/movies/:id/reviews', requireId, asyncRoute(async (req, res) => {
  if (!await Movie.findByPk(req.params.id)) throw new ApiError(404, 'Фильм не найден');
  if (mongoose.connection.readyState !== 1) throw new ApiError(503, 'MongoDB недоступна');
  res.json(await Review.find({ movieId: Number(req.params.id) }).sort({ createdAt: -1 }));
}));
// Учебный маршрут для гарантированной демонстрации 500
app.get('/api/demo/error-500', auth('admin'), (req, res, next) => next(new Error('Демонстрационная серверная ошибка')));
app.use((req, res, next) => next(new ApiError(404, 'Маршрут не найден')));
app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Ошибка сервера';
  if (err instanceof UniqueConstraintError) { status = 409; message = 'Запись с таким уникальным значением уже существует'; }
  else if (err instanceof ValidationError || err.name === 'ValidationError') { status = 422; message = err.errors?.map(e => e.message).join('; ') || err.message; }
  else if (err instanceof SyntaxError && 'body' in err) { status = 400; message = 'Некорректный JSON'; }
  else if (!err.status && (err.name === 'SequelizeConnectionError' || err.name === 'MongoNetworkError' || err.name === 'MongoServerSelectionError')) {
    status = 503; message = 'Сервис базы данных недоступен';
  }
  else if (status === 500) message = 'Internal Server Error';
  console.error(`[${status}]`, err.message);
  res.status(status).json({ status, error: message });
});

async function main() {
  if (!process.env.ADMIN_KEY || !process.env.USER_KEY || process.env.ADMIN_KEY === process.env.USER_KEY)
    throw new Error('Настройте различные ADMIN_KEY и USER_KEY в .env');
  await sequelize.authenticate();
  await sequelize.sync(); // Учебный проект: автоматически создаёт таблицы (не миграция)
  // MongoDB подключается при запуске. Если Mongo не работает, MySQL CRUD остаётся доступен.
  try {
    await mongoose.connect(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.MONGO_DB || 'moviemanager', serverSelectionTimeoutMS: 3000
    });
    console.log('MongoDB: подключена');
  } catch (e) { console.warn('MongoDB недоступна:', e.message); }
  app.listen(PORT, () => console.log(`MovieManager API: http://localhost:${PORT}`));
}
main().catch(e => { console.error('Ошибка запуска:', e.message); process.exit(1); });
