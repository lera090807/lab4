import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';
import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';

const Checkout = () => {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [formData, setFormData] = useState({
    deliveryAddress: user?.defaultAddress || '',
    deliveryDate: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadCart();
    if (user?.defaultAddress) {
      setFormData((prev) => ({ ...prev, deliveryAddress: user.defaultAddress }));
    }
  }, [user]);

  const loadCart = async () => {
    try {
      const res = await api.get('/cart');
      setCart(res.data);
      if (res.data.items.length === 0) {
        navigate('/cart');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  //! валидация даты доставки (не может быть в прошлом)
  const validateDate = (dateString) => {
    const selectedDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    return selectedDate >= today;
  };

  //! валидация адреса
  const validateAddress = (address) => {
    const trimmedAddress = address.trim();
    
    if (trimmedAddress.length < 10) {
      return false;
    }
    
    const hasLetters = /[а-яА-Яa-zA-Z]/.test(trimmedAddress);
    if (!hasLetters) {
      return false;
    }
    
    const addressKeywords = [
      'город', 'г.', 'улица', 'ул.', 'проспект', 'пр.', 'переулок', 'пер.',
      'бульвар', 'б-р', 'площадь', 'пл.', 'дом', 'д.', 'квартира', 'кв.',
      'street', 'st.', 'avenue', 'ave.', 'road', 'rd.', 'house', 'apt.'
    ];
    const lowerAddress = trimmedAddress.toLowerCase();
    const hasKeyword = addressKeywords.some(keyword => lowerAddress.includes(keyword));
    const hasNumbers = /\d/.test(trimmedAddress);
    
    return hasKeyword || hasNumbers;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.deliveryAddress || !formData.deliveryDate) {
      setError('Заполните все поля');
      return;
    }

    //! валидация адреса
    if (!validateAddress(formData.deliveryAddress)) {
      setError('Введите корректный адрес (минимум 10 символов, должен содержать название улицы или номер дома)');
      return;
    }

    if (!validateDate(formData.deliveryDate)) {
      setError('Дата доставки не может быть в прошлом');
      return;
    }

    setLoading(true);
    try {
      await api.post('/orders', formData);
      navigate('/orders');
    } catch (err) {
      setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <ProtectedRoute>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">Оформление заказа</h1>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Данные доставки
            </h2>

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Адрес доставки
                </label>
                <input
                  type="text"
                  name="deliveryAddress"
                  value={formData.deliveryAddress}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Дата доставки
                </label>
                <input
                  type="date"
                  name="deliveryDate"
                  value={formData.deliveryDate}
                  onChange={handleChange}
                  min={today}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-pink-500 to-rose-600 text-white px-6 py-3 rounded-lg hover:from-pink-600 hover:to-rose-700 text-lg font-semibold disabled:opacity-50 shadow-lg transition"
              >
                {loading ? 'Оформление...' : 'Оформить заказ'}
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Ваш заказ
            </h2>

            <div className="space-y-3 mb-4">
              {cart.items.map((item) => (
                <div key={item.id} className="flex justify-between text-gray-700 dark:text-gray-300">
                  <span>
                    {item.product.name} x{item.quantity}
                  </span>
                  <span>{item.product.price * item.quantity} ₽</span>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
              <div className="flex justify-between text-xl font-bold text-gray-900 dark:text-white">
                <span>Итого:</span>
                <span className="text-pink-600 dark:text-pink-400">{cart.total} ₽</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default Checkout;

