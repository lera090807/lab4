import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/api';
import licoImage from '../assets/images/lico.jpg'; 
import dekorImage from '../assets/images/dekor.jpg'; 
import teloImage from '../assets/images/telo.jpg'; 
import parfumImage from '../assets/images/parfum.jpg';  
import volosyImage from '../assets/images/volosy.jpg';
import './Home.css';

const Home = () => {
  const [promokod, setPromokod] = useState('');
  const [oshibkaPromokoda, setOshibkaPromokoda] = useState('');
  const [uspehPromokoda, setUspehPromokoda] = useState('');
  const [tekushiySlayd, setTekushiySlayd] = useState(0);
  const navigate = useNavigate();

  const otpravitPromokod = async (e) => {
    e.preventDefault();
    setOshibkaPromokoda('');
    setUspehPromokoda('');

    if (!promokod.trim()) {
      setOshibkaPromokoda('Введите промокод');
      return;
    }

    try {
      const res = await api.post('/coupons/check', { code: promokod.trim() });
      if (res.data.valid) {
        setUspehPromokoda(`Промокод "${promokod}" применен! Скидка ${res.data.discount}%`);
        //! сохраняем промокод в localStorage для использования при оформлении заказа
        localStorage.setItem('promoCode', promokod.trim());
        setTimeout(() => {
          navigate('/products');
        }, 1500);
      }
    } catch (err) {
      setOshibkaPromokoda(err.response?.data?.error || 'Промокод недействителен');
    }
  };
  const slaydy = [
    {
      title: 'до -30% по промокоду',
      subtitle: 'для тех, кому хочется больше:',
      description: 'успейте забрать выгоду до 19.11',
      discount: '30%'
    },
    {
      title: 'Новая коллекция',
      subtitle: 'откройте для себя:',
      description: 'эксклюзивные товары уже в продаже',
      discount: '20%'
    },
    {
      title: 'Специальное предложение',
      subtitle: 'только сегодня:',
      description: 'скидки на все категории товаров',
      discount: '25%'
    }
  ];

  //! автопрокрутка карусели
  useEffect(() => {
    const interval = setInterval(() => {
      setTekushiySlayd((prev) => (prev + 1) % slaydy.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [slaydy.length]);

  //!если prev = 0: (0 + 1) % 3 = 1 % 3 = 1

  const pereytiNaSlayd = (index) => {
    setTekushiySlayd(index);
  };

  const predydushiySlayd = () => {
    setTekushiySlayd((prev) => (prev - 1 + slaydy.length) % slaydy.length);
  };

  const sleduyushiySlayd = () => {
    setTekushiySlayd((prev) => (prev + 1) % slaydy.length);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black">
      <div className="bg-gradient-to-br from-pink-400 via-rose-500 to-pink-600 text-white relative overflow-hidden">
        <div className="home-carousel">
          <div className="home-carousel-inner">
            {slaydy.map((slayd, index) => (
              <div
                key={index}
                className={`home-carousel-item ${index === tekushiySlayd ? 'active' : ''}`}
              >
                <div className="relative min-h-[500px] flex items-center">
                  <div className="absolute inset-0">
                    <div className="absolute top-10 left-20 text-6xl opacity-30 transform rotate-12">{slayd.discount}</div>
                    <div className="absolute top-32 right-32 text-5xl opacity-30 transform -rotate-12">15%</div>
                    <div className="absolute bottom-20 left-1/4 text-4xl opacity-30 transform rotate-45">10%</div>
                    <div className="absolute top-1/3 right-1/4 text-5xl opacity-30 transform -rotate-45">25%</div>
                  </div>

                  <div className="container mx-auto px-4 py-16 relative z-10">
                    <div className="grid md:grid-cols-2 gap-8 items-center">
                      <div className="flex justify-center">
                        <div className="bg-pink-300 bg-opacity-80 p-8 rounded-2xl shadow-2xl">
                          <form onSubmit={otpravitPromokod} className="text-center">
                            <div className="text-2xl font-bold text-gray-900 mb-4">ВВЕДИТЕ ПРОМОКОД</div>
                            <input
                              type="text"
                              value={promokod}
                              onChange={(e) => setPromokod(e.target.value.toUpperCase())}
                              placeholder="Введите промокод"
                              className="bg-white text-gray-900 px-8 py-6 rounded-lg text-2xl font-bold mb-2 shadow-lg w-full text-center focus:outline-none focus:ring-2 focus:ring-pink-500"
                            />
                            {oshibkaPromokoda && (
                              <div className="text-red-600 text-sm mb-2 font-semibold">{oshibkaPromokoda}</div>
                            )}
                            {uspehPromokoda && (
                              <div className="text-green-600 text-sm mb-2 font-semibold">{uspehPromokoda}</div>
                            )}
                          </form>
                        </div>
                      </div>
                      <div>
                        <h1 className="text-5xl font-bold mb-4 drop-shadow-lg">
                          {slayd.title}
                        </h1>
                        <p className="text-xl mb-2">{slayd.subtitle}</p>
                        <p className="text-lg mb-6 opacity-90">
                          {slayd.description}
                        </p>
                        <Link
                          to="/products"
                          className="inline-block bg-black text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-gray-800 transition shadow-lg"
                        >
                          УЗНАТЬ ПОДРОБНЕЕ →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            className="home-carousel-control home-carousel-control-prev"
            onClick={predydushiySlayd}
            aria-label="Previous"
          >
            <span className="home-carousel-control-icon" aria-hidden="true"></span>
          </button>
          <button
            className="home-carousel-control home-carousel-control-next"
            onClick={sleduyushiySlayd}
            aria-label="Next"
          >
            <span className="home-carousel-control-icon" aria-hidden="true"></span>
          </button>

          <div className="home-carousel-indicators">
            {slaydy.map((_, index) => (
              <button
                key={index}
                className={`home-carousel-indicator ${index === tekushiySlayd ? 'active' : ''}`}
                onClick={() => pereytiNaSlayd(index)}
                aria-label={`Slide ${index + 1}`}
              ></button>
            ))}
          </div>
        </div>
      </div>


      <div className="container mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-900 dark:text-white">Популярные категории</h2>
        <div className="flex justify-center gap-6 flex-wrap pb-4">
          <Link
            to="/products?category=Уход за лицом"
            className="flex-shrink-0 w-28 text-center group"
          >
            <div className="w-28 h-28 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mb-2 group-hover:bg-pink-100 dark:group-hover:bg-pink-900 transition shadow-md overflow-hidden">
              <img 
                src={licoImage} 
                alt="Уход за лицом" 
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Уход за лицом</p>
          </Link>

          <Link
            to="/products?category=Декоративная косметика"
            className="flex-shrink-0 w-28 text-center group"
          >
            <div className="w-28 h-28 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mb-2 group-hover:bg-pink-100 dark:group-hover:bg-pink-900 transition shadow-md overflow-hidden">
              <img 
                src={dekorImage} 
                alt="Декоративная косметика" 
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Декоративная</p>
          </Link>

          <Link
            to="/products?category=Уход за телом"
            className="flex-shrink-0 w-28 text-center group"
          >
            <div className="w-28 h-28 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mb-2 group-hover:bg-pink-100 dark:group-hover:bg-pink-900 transition shadow-md overflow-hidden">
              <img 
                src={teloImage} 
                alt="Уход за телом" 
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Уход за телом</p>
          </Link>

          <Link
            to="/products?category=Парфюмерия"
            className="flex-shrink-0 w-28 text-center group"
          >
            <div className="w-28 h-28 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mb-2 group-hover:bg-pink-100 dark:group-hover:bg-pink-900 transition shadow-md overflow-hidden">
              <img 
                src={parfumImage} 
                alt="Парфюмерия" 
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Парфюмерия</p>
          </Link>

          <Link
            to="/products?category=Уход за волосами"
            className="flex-shrink-0 w-28 text-center group"
          >
            <div className="w-28 h-28 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mb-2 group-hover:bg-pink-100 dark:group-hover:bg-pink-900 transition shadow-md overflow-hidden">
              <img 
                src={volosyImage} 
                alt="Уход за волосами" 
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Волосы</p>
          </Link>
        </div>
      </div>
      <div className="bg-pink-400 text-white py-4">
        <div className="container mx-auto px-4">
          <Link to="/products" className="flex items-center justify-between group">
            <span className="text-lg font-semibold">
              Дополнительная скидка -5% при оплате Яндекс Сплит →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Home;

