// Валидация данных
import { body, validationResult } from 'express-validator';

export const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map(validation => validation.run(req)));
    
    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }
    
    return res.status(400).json({ errors: errors.array() });
  };
};

//! валидация регистрации
export const validateRegister = validate([
  body('fullName').trim().notEmpty().withMessage('ФИО обязательно для заполнения'),
  body('email').isEmail().withMessage('Введите корректный email'),
  body('password').isLength({ min: 6 }).withMessage('Пароль должен содержать минимум 6 символов'),
  body('phone').trim().notEmpty().withMessage('Телефон обязателен для заполнения'),
  body('defaultAddress').trim().notEmpty().withMessage('Адрес по умолчанию обязателен для заполнения'),
]);

//! валидация авторизации
export const validateLogin = validate([
  body('email').isEmail().withMessage('Введите корректный email'),
  body('password').notEmpty().withMessage('Пароль обязателен для заполнения'),
]);

//! валидация восстановления пароля
export const validateForgotPassword = validate([
  body('fullName').trim().notEmpty().withMessage('ФИО обязательно для заполнения'),
  body('email').isEmail().withMessage('Введите корректный email'),
  body('newPassword').isLength({ min: 6 }).withMessage('Пароль должен содержать минимум 6 символов'),
]);

//! валидация сброса пароля
export const validateResetPassword = validate([
  body('token').notEmpty().withMessage('Токен обязателен для заполнения'),
  body('password').isLength({ min: 6 }).withMessage('Пароль должен содержать минимум 6 символов'),
]);

//! валидация заказа
export const validateOrder = validate([
  body('deliveryAddress')
    .trim()
    .notEmpty()
    .withMessage('Адрес доставки обязателен для заполнения')
    .isLength({ min: 10 })
    .withMessage('Адрес должен содержать минимум 10 символов')
    .custom((value) => {
      const trimmedAddress = value.trim();
      
      //! проверяем, что адрес содержит буквы
      const hasLetters = /[а-яА-Яa-zA-Z]/.test(trimmedAddress);
      if (!hasLetters) {
        throw new Error('Адрес должен содержать буквы');
      }
      
      //! проверяем наличие ключевых слов адреса или цифр
      const addressKeywords = [
        'город', 'г.', 'улица', 'ул.', 'проспект', 'пр.', 'переулок', 'пер.',
        'бульвар', 'б-р', 'площадь', 'пл.', 'дом', 'д.', 'квартира', 'кв.',
        'street', 'st.', 'avenue', 'ave.', 'road', 'rd.', 'house', 'apt.'
      ];
      const lowerAddress = trimmedAddress.toLowerCase();
      const hasKeyword = addressKeywords.some(keyword => lowerAddress.includes(keyword));
      const hasNumbers = /\d/.test(trimmedAddress);
      
      if (!hasKeyword && !hasNumbers) {
        throw new Error('Адрес должен содержать название улицы или номер дома');
      }
      
      return true;
    }),
  body('phone')
    .optional()
    .trim()
    .custom((value) => {
      if (!value) return true;
      
      //! убираем все пробелы, дефисы и скобки для проверки
      const cleanedPhone = value.replace(/[\s\-\(\)]/g, '');
      
      //! проверяем, начинается ли с +7 или 8
      if (cleanedPhone.startsWith('+7')) {
        //! после +7 должно быть 10 цифр
        const digits = cleanedPhone.substring(2);
        if (!/^\d{10}$/.test(digits)) {
          throw new Error('Номер телефона должен начинаться с +7 или 8 и содержать 10 цифр после кода страны');
        }
      } else if (cleanedPhone.startsWith('8')) {
        //! после 8 должно быть 10 цифр
        const digits = cleanedPhone.substring(1);
        if (!/^\d{10}$/.test(digits)) {
          throw new Error('Номер телефона должен начинаться с +7 или 8 и содержать 10 цифр после кода страны');
        }
      } else {
        throw new Error('Номер телефона должен начинаться с +7 или 8');
      }
      
      return true;
    }),
  body('city')
    .optional()
    .trim()
    .isLength({ min: 2 })
    .withMessage('Название города должно содержать минимум 2 символа')
    .custom((value) => {
      if (!value) return true;
      
      //! проверяем, что город содержит только буквы, пробелы и дефисы
      const cityPattern = /^[а-яА-Яa-zA-Z\s\-]+$/;
      if (!cityPattern.test(value)) {
        throw new Error('Название города должно содержать только буквы');
      }
      
      //! проверяем, что есть хотя бы одна буква
      const hasLetters = /[а-яА-Яa-zA-Z]/.test(value);
      if (!hasLetters) {
        throw new Error('Название города должно содержать буквы');
      }
      
      return true;
    }),
  body('deliveryDate')
    .isISO8601()
    .withMessage('Введите корректную дату доставки')
    .custom((value) => {
      const deliveryDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      deliveryDate.setHours(0, 0, 0, 0);
      if (deliveryDate < today) {
        throw new Error('Дата доставки не может быть в прошлом');
      }
      return true;
    }),
  body('paymentMethod')
    .optional()
    .isIn(['card', 'sbp', 'cash'])
    .withMessage('Способ оплаты должен быть: карта, СБП или наличные'),
]);

//! валидация отзыва
export const validateReview = validate([
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Рейтинг должен быть от 1 до 5'),
  body('comment')
    .trim()
    .notEmpty()
    .withMessage('Комментарий обязателен для заполнения')
    .isLength({ min: 10 })
    .withMessage('Комментарий должен содержать минимум 10 символов')
    .isLength({ max: 1000 })
    .withMessage('Комментарий не должен превышать 1000 символов'),
]);

//! валидация товара
export const validateProduct = validate([
  body('name').trim().notEmpty().withMessage('Название товара обязательно для заполнения'),
  body('description').trim().notEmpty().withMessage('Описание обязательно для заполнения'),
  body('price').isFloat({ min: 0 }).withMessage('Цена должна быть положительным числом'),
  body('categoryId').isInt().withMessage('Необходимо указать корректный ID категории'),
  body('imageUrl')
    .optional({ nullable: true, checkFalsy: true })
    .custom((value) => {
      if (!value || value === '') return true;
      try {
        new URL(value);
        return true;
      } catch {
        // Если не полный URL, проверяем что это путь к файлу
        return value.startsWith('/') || value.startsWith('./') || value.startsWith('../');
      }
    })
    .withMessage('URL изображения должен быть корректным'),
]);

