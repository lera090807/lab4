import { useState, useEffect } from 'react';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';

const Reviews = ({ productId }) => {
  const [otzyvy, setOtzyvy] = useState([]);
  const [zagruzka, setZagruzka] = useState(true);
  const [pokazatFormu, setPokazatFormu] = useState(false);
  const [formaOtziv, setFormaOtziv] = useState({ rating: 5, comment: '' });
  const [nachalnieDannie, setNachalnieDannie] = useState(null);
  const [oshibka, setOshibka] = useState('');
  const { isAuthenticated, user, isAdmin } = useAuth();

  useEffect(() => {
    zagruzitOtzyvy();
  }, [productId]);

  const zagruzitOtzyvy = async () => {
    try {
      setZagruzka(true);
      const res = await api.get(`/reviews/product/${productId}`);
      setOtzyvy(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setZagruzka(false);
    }
  };

  const otzivPolzovatelya = otzyvy.find((r) => r.userId === user?.id);

  //! проверка, были ли изменения
  const estIzmeneniya = () => {
    //! если это новый отзыв, проверяем только наличие комментария (минимум 10 символов)
    if (!nachalnieDannie) {
      return formaOtziv.comment.trim().length >= 10 && formaOtziv.comment.trim().length <= 1000;
    }
    
    return (
      formaOtziv.rating !== nachalnieDannie.rating ||
      formaOtziv.comment.trim() !== nachalnieDannie.comment.trim()
    );
  };

  const otpravitOtziv = async (e) => {
    e.preventDefault();
    setOshibka('');

    //! проверка изменений перед отправкой
    if (!estIzmeneniya()) {
      if (nachalnieDannie) {
        setOshibka('Нет изменений для сохранения');
      } else {
        setOshibka('Введите комментарий (минимум 10 символов)');
      }
      return;
    }

    if (!formaOtziv.comment.trim()) {
      setOshibka('Введите комментарий');
      return;
    }

    if (formaOtziv.comment.trim().length < 10) {
      setOshibka('Комментарий должен содержать минимум 10 символов');
      return;
    }

    if (formaOtziv.comment.trim().length > 1000) {
      setOshibka('Комментарий не должен превышать 1000 символов');
      return;
    }

    try {
      await api.post(`/reviews/product/${productId}`, formaOtziv);
      setFormaOtziv({ rating: 5, comment: '' });
      setNachalnieDannie(null);
      setPokazatFormu(false);
      zagruzitOtzyvy();
    } catch (err) {
      setOshibka(err.response?.data?.error || 'Ошибка');
    }
  };

  const udalitOtziv = async (reviewId) => {
    if (!confirm('Удалить отзыв?')) return;

    try {
      await api.delete(`/reviews/${reviewId}`);
      zagruzitOtzyvy();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  const redaktirovatOtziv = () => {
    if (otzivPolzovatelya) {
      const nachalnieDannieOtziv = {
        rating: otzivPolzovatelya.rating,
        comment: otzivPolzovatelya.comment,
      };
      setFormaOtziv(nachalnieDannieOtziv);
      setNachalnieDannie(nachalnieDannieOtziv);
      setPokazatFormu(true);
    }
  };

  if (zagruzka) {
    return <div className="text-center py-4">Загрузка отзывов...</div>;
  }

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">Отзывы</h2>

      {isAuthenticated && !isAdmin && (
        <div className="mb-4">
          {!pokazatFormu ? (
            !otzivPolzovatelya ? (
              <button
                onClick={() => {
                  setPokazatFormu(true);
                  setNachalnieDannie(null);
                  setFormaOtziv({ rating: 5, comment: '' });
                }}
                className="bg-gradient-to-r from-pink-500 to-rose-600 text-white px-4 py-2 rounded hover:from-pink-600 hover:to-rose-700 font-semibold transition"
              >
                Добавить отзыв
              </button>
            ) : (
              <button
                onClick={redaktirovatOtziv}
                className="bg-gradient-to-r from-pink-500 to-rose-600 text-white px-4 py-2 rounded hover:from-pink-600 hover:to-rose-700 font-semibold transition"
              >
                Редактировать мой отзыв
              </button>
            )
          ) : (
            <form onSubmit={otpravitOtziv} className="bg-black dark:bg-black p-4 rounded-lg shadow-lg border border-gray-800" style={{ backgroundColor: '#000000' }}>
              {oshibka && (
                <div className="bg-red-900 border border-red-600 text-red-200 px-4 py-3 rounded mb-4">
                  {oshibka}
                </div>
              )}

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-200 dark:text-gray-200 mb-1">
                  Оценка
                </label>
                <select
                  value={formaOtziv.rating}
                  onChange={(e) => setFormaOtziv({ ...formaOtziv, rating: parseInt(e.target.value) })}
                  className="px-3 py-2 border border-gray-600 rounded-md bg-gray-800 text-gray-200"
                >
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} из 5
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-200 dark:text-gray-200 mb-1">
                  Комментарий <span className="text-gray-400">(минимум 10 символов)</span>
                </label>
                <textarea
                  value={formaOtziv.comment}
                  onChange={(e) => setFormaOtziv({ ...formaOtziv, comment: e.target.value })}
                  required
                  rows="4"
                  minLength={10}
                  maxLength={1000}
                  className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-800 text-gray-200"
                  placeholder="Напишите ваш отзыв (минимум 10 символов)"
                />
                <p className="text-xs text-gray-400 mt-1">
                  {formaOtziv.comment.length}/1000 символов {formaOtziv.comment.length < 10 && `(минимум ${10 - formaOtziv.comment.length} еще)`}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={!estIzmeneniya()}
                  className={`bg-gradient-to-r from-pink-500 to-rose-600 text-white px-4 py-2 rounded font-semibold transition ${
                    !estIzmeneniya()
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:from-pink-600 hover:to-rose-700'
                  }`}
                >
                  {otzivPolzovatelya ? 'Обновить' : 'Отправить'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPokazatFormu(false);
                    setFormaOtziv({ rating: 5, comment: '' });
                    setNachalnieDannie(null);
                  }}
                  className="bg-gray-700 text-gray-200 px-4 py-2 rounded hover:bg-gray-600 transition"
                >
                  Отмена
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="space-y-4">
        {otzyvy.map((otziv) => (
          <div
            key={otziv.id}
            className="bg-black dark:bg-black p-4 rounded-lg shadow-lg border border-gray-800"
            style={{ backgroundColor: '#000000' }}
          >
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="font-semibold text-white">{otziv.userName}</p>
                <p className="text-gray-300">Оценка: {otziv.rating} из 5</p>
              </div>
              {isAuthenticated && isAdmin && (
                <button
                  onClick={() => udalitOtziv(otziv.id)}
                  className="text-red-400 hover:text-red-300 text-sm transition"
                >
                  Удалить
                </button>
              )}
            </div>
            <p className="text-gray-200 dark:text-gray-200">{otziv.comment}</p>
            <p className="text-xs text-gray-400 dark:text-gray-400 mt-2">
              {new Date(otziv.createdAt).toLocaleDateString('ru-RU')}
            </p>
          </div>
        ))}
      </div>

      {otzyvy.length === 0 && (
        <p className="text-gray-400 dark:text-gray-400">Пока нет отзывов</p>
      )}
    </div>
  );
};

export default Reviews;

