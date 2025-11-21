import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import fon1Image from '../assets/images/fon1.jpg';

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tovary, setTovary] = useState([]);
  const [kategorii, setKategorii] = useState([]);
  const [zagruzka, setZagruzka] = useState(true);
  const [oshibka, setOshibka] = useState('');
  const [filtry, setFiltry] = useState({
    category: searchParams.get('category') || '',
    minPrice: '',
    maxPrice: '',
    search: '',
  });
  const { isAuthenticated, isAdmin } = useAuth();

  useEffect(() => {
    zagruzitKategorii();
  }, []);

  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      const decodedCategory = decodeURIComponent(categoryParam);
      setFiltry((prev) => {
        if (prev.category !== decodedCategory) {
          return { ...prev, category: decodedCategory };
        }
        return prev;
      });
    } else {
      setFiltry((prev) => {
        if (prev.category !== '') {
          return { ...prev, category: '' };
        }
        return prev;
      });
    }
  }, [searchParams]);

  const zagruzitKategorii = async () => {
    try {
      const res = await api.get('/products/categories/all');
      setKategorii(res.data);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.response?.data?.error || err.message || 'Ошибка загрузки категорий';
      setOshibka(errorMsg);
    }
  };

  //! загрузка товаров с учетом фильтров
  const zagruzitTovary = async () => {
    try {
      setZagruzka(true);
      setOshibka('');
      const params = {};
      if (filtry.category) params.category = filtry.category;
      if (filtry.minPrice) params.minPrice = filtry.minPrice;
      if (filtry.maxPrice) params.maxPrice = filtry.maxPrice;
      if (filtry.search) params.search = filtry.search;

      const res = await api.get('/products', { params });
      setTovary(res.data);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.response?.data?.error || err.message || 'Ошибка загрузки товаров';
      setOshibka(errorMsg);
    } finally {
      setZagruzka(false);
    }
  };

  useEffect(() => {
    zagruzitTovary();
  }, [filtry]);

  useEffect(() => {
    zagruzitKategorii();
  }, []);

  //! добавление товара в корзину
  const dobavitVKorzinu = async (productId) => {
    if (!isAuthenticated) {
      alert('Войдите в аккаунт для добавления в корзину');
      return;
    }

    if (isAdmin) {
      alert('Администратор не может добавлять товары в корзину');
      return;
    }

    try {
      //! проверяем текущее количество товара в корзине
      const cartRes = await api.get('/cart');
      const existingItem = cartRes.data.items.find(item => item.productId === productId);
      
      if (existingItem && existingItem.quantity >= 30) {
        alert('Максимальное количество товара в корзине - 30 штук');
        return;
      }

      await api.post('/cart/add', { productId, quantity: 1 });
      alert('Товар добавлен в корзину');
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  const izmenitFiltr = (key, value) => {
    const novieFiltry = { ...filtry, [key]: value };
    setFiltry(novieFiltry);
    
    if (key === 'category') {
      if (value) {
        setSearchParams({ category: encodeURIComponent(value) });
      } else {
        setSearchParams({});
      }
    }
  };

  if (zagruzka) {
    return <div className="container mx-auto px-4 py-10 text-center">Загрузка...</div>;
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black relative">
      <div className="absolute inset-0 bg-cover bg-center opacity-10 dark:opacity-20">
        <img 
          src={fon1Image} 
          alt="Background" 
          className="w-full h-full object-cover grayscale"
        />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">Каталог товаров</h1>

      <div className="flex gap-6">
        <aside className="w-64 flex-shrink-0">
          <div className="bg-white dark:bg-black p-4 rounded-lg shadow sticky top-4 border border-gray-800">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Фильтры</h2>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Категории
              </label>
              <div className="space-y-2">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="category"
                    value=""
                    checked={filtry.category === ''}
                    onChange={(e) => izmenitFiltr('category', e.target.value)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Все</span>
                </label>
                {kategorii.map((kategoria) => (
                  <label key={kategoria.id} className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="category"
                      value={kategoria.name}
                      checked={filtry.category === kategoria.name}
                      onChange={(e) => izmenitFiltr('category', e.target.value)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{kategoria.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Цена, ₽
              </label>
              <div className="space-y-2">
                <input
                  type="number"
                  value={filtry.minPrice}
                  onChange={(e) => izmenitFiltr('minPrice', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                  placeholder="От"
                />
                <input
                  type="number"
                  value={filtry.maxPrice}
                  onChange={(e) => izmenitFiltr('maxPrice', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                  placeholder="До"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Поиск
              </label>
              <input
                type="text"
                value={filtry.search}
                onChange={(e) => izmenitFiltr('search', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                placeholder="Поиск..."
              />
            </div>
          </div>
        </aside>

        <div className="flex-1">
          {oshibka && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {oshibka}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tovary.map((tovar) => (
              <div
                key={tovar.id}
                className="bg-white dark:bg-black rounded-lg shadow overflow-hidden hover:shadow-xl transition relative border border-gray-800">
                <div className="relative">
                  {tovar.imageUrl ? (
                    <img
                      src={tovar.imageUrl}
                      alt={tovar.name}
                      className="w-full h-64 object-contain bg-gray-50 dark:bg-black"
                    />
                  ) : (
                    <div className="w-full h-64 bg-gray-200 dark:bg-black flex items-center justify-center border border-gray-800">
                      <span className="text-gray-400">Нет фото</span>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  {tovar.avgRating > 0 ? (
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        Оценка: {tovar.avgRating.toFixed(1)} из 5
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-500">
                        ({tovar.reviewCount})
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm text-gray-400 dark:text-gray-500">Нет отзывов</span>
                    </div>
                  )}

                  <Link to={`/products/${tovar.id}`}>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1 hover:text-pink-600 dark:hover:text-pink-400 line-clamp-2">
                      {tovar.name}
                    </h3>
                  </Link>

                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    {tovar.categoryName}
                  </p>

                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                    {tovar.description}
                  </p>

                  <div className="flex justify-between items-center pt-3 border-t border-gray-200 dark:border-gray-700">
                    <span className="text-xl font-bold text-pink-600 dark:text-pink-400">
                      {tovar.price} ₽
                    </span>
                    <button
                      onClick={() => dobavitVKorzinu(tovar.id)}
                      className="bg-gradient-to-r from-pink-500 to-rose-600 text-white px-4 py-2 rounded hover:from-pink-600 hover:to-rose-700 font-semibold text-sm transition"
                    >
                      В корзину
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {tovary.length === 0 && (
            <div className="text-center py-20 text-gray-600 dark:text-gray-400">
              <p className="text-xl mb-2">Товары не найдены</p>
              <p className="text-sm">Попробуйте изменить фильтры</p>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default Products;

