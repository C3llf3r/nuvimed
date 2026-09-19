import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldAlert, HeartPulse, MapPin, Bone, Activity, ArrowRight, Menu } from 'lucide-react';
import '../../landing-style.css';

import AuthSidebar from '../../components/AuthSidebar';

export default function Landing() {
  const { t, i18n } = useTranslation();
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center h-16">
          <div className="flex items-center gap-2">
            <HeartPulse className="text-nuvi-orange w-8 h-8" />
            <span className="font-bold text-xl tracking-tight text-gray-900">NuviMed<span className="text-nuvi-orange">.</span></span>
          </div>
          <div className="hidden md:flex space-x-8 items-center font-medium text-sm">
            <a href="#how-it-works" className="text-gray-600 hover:text-nuvi-orange transition-colors">Cómo Funciona</a>
            <a href="#pets" className="text-gray-600 hover:text-nuvi-orange transition-colors">Para Mascotas</a>
            <a href="#demo" className="text-gray-600 hover:text-nuvi-orange transition-colors">Escanear Demo</a>
            <div className="flex border border-gray-200 rounded-full p-1 bg-gray-50">
              <button onClick={() => changeLanguage('es')} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${i18n.language === 'es' ? 'bg-white shadow-sm text-nuvi-orange' : 'text-gray-400 hover:text-gray-600'}`}>ES</button>
              <button onClick={() => changeLanguage('en')} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${i18n.language === 'en' ? 'bg-white shadow-sm text-nuvi-orange' : 'text-gray-400 hover:text-gray-600'}`}>EN</button>
            </div>
            <button onClick={() => { setAuthMode('login'); setIsAuthOpen(true); }} className="bg-nuvi-orange text-white px-5 py-2.5 rounded-full hover:bg-orange-700 transition-colors shadow-md shadow-orange-500/20 inline-block">{t('login')}</button>
          </div>
          <button className="md:hidden text-gray-500"><Menu /></button>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative overflow-hidden bg-white">
        <div className="absolute inset-0 bg-gradient-to-br from-nuvi-light to-white z-0"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 relative z-10 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-orange-700 font-semibold text-xs uppercase tracking-wide mb-6">
              <ShieldAlert size={14} /> Protección Inteligente
            </div>
            <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-gray-900 leading-tight mb-6">
              Tu historial médico <br/>
              <span className="text-nuvi-orange">en un escaneo.</span>
            </h1>
            <p className="text-lg text-gray-600 mb-8 max-w-lg leading-relaxed">
              {t('description')}. Lleva tu información vital siempre contigo. En caso de emergencia, los paramédicos esanean tu QR y tus contactos reciben tu ubicación GPS al instante.
            </p>
            <div className="flex gap-4">
              <button onClick={() => { setAuthMode('register'); setIsAuthOpen(true); }} className="bg-gray-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-gray-800 transition-colors shadow-lg flex items-center gap-2 inline-flex">
                Crear mi Perfil Gratis <ArrowRight size={18} />
              </button>
            </div>
          </div>
          <div className="relative">
             <div className="absolute inset-0 bg-gradient-to-tr from-orange-200 to-orange-50 rounded-[3rem] transform rotate-3 scale-105"></div>
             <img src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Medical App" className="relative rounded-[2.5rem] shadow-2xl border-4 border-white object-cover h-[500px] w-full" />
             {/* Floating UI Element */}
             <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-2xl shadow-xl border border-gray-100 flex items-center gap-4 animate-bounce" style={{animationDuration: '3s'}}>
               <div className="bg-red-100 p-3 rounded-full text-red-600"><MapPin /></div>
               <div>
                 <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Alerta Enviada</p>
                 <p className="text-sm font-bold text-gray-900">Ubicación compartida con Familia</p>
               </div>
             </div>
          </div>
        </div>
      </header>

      {/* Features */}
      <section id="how-it-works" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">¿Cómo salva vidas NuviMed?</h2>
            <p className="mt-4 text-gray-600 max-w-2xl mx-auto">Tecnología de respuesta rápida diseñada para los momentos donde cada segundo cuenta.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Activity className="text-blue-600 w-8 h-8"/>, bg: "bg-blue-50", title: "Perfil Vital Completo", desc: "Alergias, tipo de sangre, cirugías previas y medicación actual disponible en milisegundos para los rescatistas." },
              { icon: <ShieldAlert className="text-orange-600 w-8 h-8"/>, bg: "bg-orange-50", title: "Código QR Inviolable", desc: "Llévalo en una pulsera, tarjeta o casco. Protegido criptográficamente para resguardar tu privacidad médica." },
              { icon: <MapPin className="text-red-600 w-8 h-8"/>, bg: "bg-red-50", title: "Alertas GPS Automáticas", desc: "Al escanear el QR, tus contactos de emergencia reciben inmediatamente tu ubicación exacta por WhatsApp o SMS." }
            ].map((f, i) => (
              <div key={i} className="p-8 rounded-3xl border border-gray-100 hover:shadow-xl transition-shadow bg-white">
                <div className={`w-16 h-16 rounded-2xl ${f.bg} flex items-center justify-center mb-6`}>
                  {f.icon}
                </div>
                <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-gray-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pet Section */}
      <section id="pets" className="py-24 bg-nuvi-light border-y border-orange-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-16 items-center">
          <div className="order-2 md:order-1 bg-white p-8 rounded-3xl shadow-xl border border-orange-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-orange-100 p-3 rounded-full text-nuvi-orange"><Bone size={24} /></div>
              <h3 className="text-2xl font-bold text-gray-900">{t('pet_title')}</h3>
            </div>
            <p className="text-gray-600 mb-8">{t('pet_subtitle')} Si se pierde, quien lo encuentre solo debe escanear su placa para avisarte.</p>
            
            <form className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">{t('pet_name')}</label>
                <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-nuvi-orange focus:border-nuvi-orange transition-all outline-none" placeholder="Ej. Firulais" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('pet_species')}</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-nuvi-orange outline-none" placeholder="Ej. Perro" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('pet_breed')}</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-nuvi-orange outline-none" placeholder="Ej. Golden" />
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-xl flex items-center justify-between border border-gray-100 mt-6">
                <span className="font-bold text-gray-900">{t('pet_price')}</span>
                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-md font-bold uppercase tracking-wider">Premium</span>
              </div>
              <button type="button" onClick={() => alert('Conectando a Stripe...')} className="w-full bg-nuvi-orange text-white py-4 rounded-xl font-bold text-lg hover:bg-orange-700 transition-colors shadow-lg shadow-orange-500/30">
                {t('pet_submit')}
              </button>
            </form>
          </div>
          
          <div className="order-1 md:order-2">
            <h2 className="text-4xl font-extrabold text-gray-900 mb-6">Ellos también son familia.</h2>
            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              Extiende la protección de NuviMed a tus mascotas. Con la placa inteligente, no necesitas costosos microchips: cualquier smartphone puede devolverte a tu mejor amigo.
            </p>
            <ul className="space-y-4">
              {['Alerta GPS instantánea en tu WhatsApp', 'Perfil veterinario completo (Vacunas, Alergias)', 'Placa QR resistente al agua y polvo', 'Sin necesidad de instalar apps para escanear'].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-gray-700 font-medium">
                  <div className="bg-green-100 text-green-600 rounded-full p-1"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12 text-sm text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 text-white">
             <HeartPulse className="text-nuvi-orange w-6 h-6" />
             <span className="font-bold text-lg">NuviMed</span>
          </div>
          <p>© 2026 NuviMed Systems. Todos los derechos reservados. Global Medical Security.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white transition-colors">Términos</a>
            <a href="#" className="hover:text-white transition-colors">Privacidad</a>
            <a href="#" className="hover:text-white transition-colors">Soporte</a>
          </div>
        </div>
      </footer>
      
      <AuthSidebar 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        initialMode={authMode} 
      />
    </div>
  );
}
