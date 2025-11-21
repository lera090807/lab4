import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [formaRegistracii, setFormaRegistracii] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    defaultAddress: 'Нажимоский проспект 21',
  });
  const [oshibka, setOshibka] = useState('');
  const [zagruzka, setZagruzka] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const izmenitPole = (e) => {
    setFormaRegistracii({ ...formaRegistracii, [e.target.name]: e.target.value });
  };

  const proveritEmail = (email) => {
    if (!email.includes('@')) {
      return false;
    }
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const proveritTelefon = (phone) => {
    //! убираем все пробелы, дефисы и скобки для проверки
    const cleanedPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    //! проверяем, начинается ли с +7 или 8
    if (cleanedPhone.startsWith('+7')) {
      //! после +7 должно быть 10 цифр
      const digits = cleanedPhone.substring(2);
      return /^\d{10}$/.test(digits);
    } else if (cleanedPhone.startsWith('8')) {
      //! после 8 должно быть 10 цифр
      const digits = cleanedPhone.substring(1);
      return /^\d{10}$/.test(digits);
    }
    return false;
  };

  const proveritAdres = (address) => {
    const trimmedAddress = address.trim();
    
    //! минимальная длина адреса
    if (trimmedAddress.length < 10) {
      return false;
    }
    
    //! проверяем, что адрес содержит не только пробелы и спецсимволы
    const hasLetters = /[а-яА-Яa-zA-Z]/.test(trimmedAddress);
    if (!hasLetters) {
      return false;
    }
    
    //! проверяем наличие ключевых слов адреса (город, улица, дом и т.д.)
    const addressKeywords = [
      'город', 'г.', 'улица', 'ул.', 'проспект', 'пр.', 'переулок', 'пер.',
      'дом', 'д.', 'квартира', 'кв.', 'корпус', 'корп.', 'строение', 'стр.',
      'city', 'street', 'st.', 'avenue', 'ave.', 'house', 'apt', 'apartment'
    ];
    
    const lowerAddress = trimmedAddress.toLowerCase();
    const hasKeyword = addressKeywords.some(keyword => lowerAddress.includes(keyword));
    
    //! также проверяем наличие цифр (обычно в адресе есть номер дома)
    const hasNumbers = /\d/.test(trimmedAddress);
    
    //! адрес считается валидным, если есть ключевое слово или есть цифры (номер дома)
    return hasKeyword || hasNumbers;
  };

  const registrirovatsya = async (e) => {
    e.preventDefault();
    setOshibka('');

    if (!formaRegistracii.fullName || !formaRegistracii.email || !formaRegistracii.password || !formaRegistracii.phone || !formaRegistracii.defaultAddress) {
      setOshibka('Заполните все поля');
      return;
    }

    if (!proveritEmail(formaRegistracii.email)) {
      setOshibka('Некорректный email. Email должен содержать символ @');
      return;
    }

    if (formaRegistracii.password.length < 6) {
      setOshibka('Пароль должен быть не менее 6 символов');
      return;
    }

    if (!proveritTelefon(formaRegistracii.phone)) {
      setOshibka('Некорректный номер телефона. Номер должен начинаться с +7 или 8 и содержать 10 цифр после кода страны');
      return;
    }

    if (!proveritAdres(formaRegistracii.defaultAddress)) {
      setOshibka('Некорректный адрес. Адрес должен содержать минимум 10 символов, включать название города, улицы и номер дома');
      return;
    }

    setZagruzka(true);
    const rezultat = await register(formaRegistracii);
    setZagruzka(false);

    if (rezultat.success) {
      navigate('/products');
    } else {
      const soobshenieObOshibke = rezultat.error || 'Ошибка регистрации';
      if (soobshenieObOshibke.includes('already exists') || soobshenieObOshibke.includes('уже зарегистрирован')) {
        setOshibka('Пользователь с таким email уже зарегистрирован');
      } else {
        setOshibka(soobshenieObOshibke);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white dark:bg-black p-8 rounded-lg shadow-lg border border-gray-800">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white uppercase">
            Регистрация
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={registrirovatsya}>
          {oshibka && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {oshibka}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                ФИО
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                value={formaRegistracii.fullName}
                onChange={izmenitPole}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formaRegistracii.email}
                onChange={izmenitPole}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Пароль (минимум 6 символов)
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formaRegistracii.password}
                onChange={izmenitPole}
                minLength={6}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Телефон (начинается с +7 или 8)
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                value={formaRegistracii.phone}
                onChange={izmenitPole}
                placeholder="+7 (999) 123-45-67 или 8 (999) 123-45-67"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500"
              />
            </div>

            <div>
              <label htmlFor="defaultAddress" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Адрес по умолчанию (город, улица, дом)
              </label>
              <input
                id="defaultAddress"
                name="defaultAddress"
                type="text"
                required
                value={formaRegistracii.defaultAddress}
                onChange={izmenitPole}
                placeholder="Например: г. Москва, ул. Ленина, д. 10, кв. 5"
                minLength={10}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={zagruzka}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 disabled:opacity-50 transition uppercase"
            >
              {zagruzka ? 'Регистрация...' : 'Зарегистрироваться'}
            </button>
          </div>

          <div className="text-center">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Уже есть аккаунт?{' '}
              <Link to="/login" className="text-pink-600 dark:text-pink-400 hover:text-pink-500">
                Войти
              </Link>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;

