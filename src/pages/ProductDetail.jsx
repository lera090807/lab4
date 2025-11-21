import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import Reviews from '../components/Reviews';
import fon1Image from '../assets/images/fon1.jpg';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tovar, setTovar] = useState(null);
  const [zagruzka, setZagruzka] = useState(true);
  const [oshibka, setOshibka] = useState('');
  const { isAuthenticated, isAdmin } = useAuth();

  useEffect(() => {
    zagruzitTovar();
  }, [id]);

  const zagruzitTovar = async () => {
    try {
      setZagruzka(true);
      const res = await api.get(`/products/${id}`);
      setTovar(res.data);
    } catch (err) {
      setOshibka('Товар не найден');
    } finally {
      setZagruzka(false);
    }
  };

  const dobavitVKorzinu = async () => {
    if (!isAuthenticated) {
      alert('Войдите в аккаунт для добавления в корзину');
      navigate('/login');
      return;
    }

    if (isAdmin) {
      alert('Администратор не может добавлять товары в корзину');
      return;
    }

    try {
      //! проверяем текущее количество товара в корзине
      const cartRes = await api.get('/cart');
      const existingItem = cartRes.data.items.find(item => item.productId === parseInt(id));
      
      if (existingItem && existingItem.quantity >= 30) {
        alert('Максимальное количество товара в корзине - 30 штук');
        return;
      }

      await api.post('/cart/add', { productId: id, quantity: 1 });
      alert('Товар добавлен в корзину');
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  if (zagruzka) {
    return <div className="container mx-auto px-4 py-10 text-center">Загрузка...</div>;
  }

  if (oshibka || !tovar) {
    return (
      <div className="container mx-auto px-4 py-10">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {oshibka || 'Товар не найден'}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black relative">
      {/* Фоновое изображение */}
      <div className="absolute inset-0 bg-cover bg-center opacity-10 dark:opacity-20">
        <img 
          src={fon1Image} 
          alt="Background" 
          className="w-full h-full object-cover grayscale"
        />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        <div className="bg-white dark:bg-black rounded-lg shadow overflow-hidden mb-6 border border-gray-800">
          <div className="md:flex">
            {tovar.imageUrl && (
              <div className="md:w-2/5 flex items-center justify-center p-6">
                <img src={tovar.imageUrl} alt={tovar.name} className="w-full max-w-md h-auto object-contain" />
              </div>
            )}
            <div className="md:w-3/5 p-6">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{tovar.name}</h1>
              <p className="text-pink-600 dark:text-pink-400 mb-4">{tovar.categoryName}</p>
              <p className="text-gray-700 dark:text-gray-300 mb-4 text-lg">{tovar.description}</p>
              
              {/* Дополнительное описание */}
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">Описание товара</h2>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                  {tovar.description || 'Качественный продукт для ежедневного использования. Изготовлен из натуральных компонентов, прошел все необходимые тесты и сертификацию. Подходит для всех типов кожи и волос. Обеспечивает длительный эффект и приятные ощущения при использовании.'}
                </p>
                <div className="mt-4 space-y-2 text-sm text-gray-500 dark:text-gray-500">
                  <p>• Высокое качество и эффективность</p>
                  <p>• Безопасный состав</p>
                  <p>• Подходит для ежедневного использования</p>
                </div>
              </div>

              <div className="flex items-center justify-between mb-6">
                <span className="text-3xl font-bold text-pink-600 dark:text-pink-400">
                  {tovar.price} ₽
                </span>
                <button
                  onClick={dobavitVKorzinu}
                  className="bg-gradient-to-r from-pink-500 to-rose-600 text-white px-6 py-3 rounded-lg hover:from-pink-600 hover:to-rose-700 text-lg font-semibold shadow-lg transition"
                >
                  В корзину
                </button>
              </div>
            </div>
          </div>
        </div>

        <Reviews productId={id} />
      </div>
    </div>
  );
};

export default ProductDetail;

