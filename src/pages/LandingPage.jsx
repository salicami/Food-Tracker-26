import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { BarChart3, Users, ShieldCheck, ArrowRight, ChefHat, ClipboardCheck, TrendingUp } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo size={32} />
            <span className="font-bold text-gray-800 text-lg">Food Tracker</span>
          </div>
          <Link to="/login" className="bg-brand-500 text-white px-5 py-2 rounded-xl font-medium hover:bg-brand-600 transition-colors text-sm">
            Ingresar al sistema
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-50 via-white to-green-50 -z-10" />
        <div className="max-w-6xl mx-auto px-6 py-20 lg:py-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-brand-100 text-brand-700 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
              <ChefHat size={16} /> SENA — Centro de Comercio y Servicios
            </div>
            <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
              Gestión Inteligente<br />para la <span className="text-brand-500">Gastronomía</span>
            </h1>
            <p className="text-lg lg:text-xl text-gray-600 mb-8 leading-relaxed max-w-2xl">
              Plataforma integral de trazabilidad de inventarios gastronómicos. 
              Control total desde la recepción hasta el plato, con flujos automatizados 
              entre Instructores, Aprendices y Proveedores.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/login" className="inline-flex items-center gap-2 bg-brand-500 text-white px-8 py-3.5 rounded-2xl font-semibold hover:bg-brand-600 transition-all hover:shadow-lg hover:shadow-brand-200 text-base">
                Ingresar al Sistema <ArrowRight size={18} />
              </Link>
              <a href="#beneficios" className="inline-flex items-center gap-2 bg-white text-gray-700 px-8 py-3.5 rounded-2xl font-medium border border-gray-200 hover:border-brand-300 transition-colors text-base">
                Conocer más
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gray-900 text-white py-12">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {[
            { n: '100%', l: 'Trazabilidad' },
            { n: '4', l: 'Roles integrados' },
            { n: '24/7', l: 'Disponibilidad' },
            { n: '0', l: 'Costo de licencia' },
          ].map((s) => (
            <div key={s.l}>
              <p className="text-3xl lg:text-4xl font-bold text-brand-400">{s.n}</p>
              <p className="text-sm text-gray-400 mt-1">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section id="beneficios" className="py-20 lg:py-28">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">Beneficios Clave</h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">Diseñado específicamente para entornos gastronómicos educativos del SENA</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-3xl border border-gray-100 p-8 hover:shadow-xl hover:shadow-gray-100 transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center mb-6">
                <BarChart3 className="text-brand-500" size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Control Total</h3>
              <p className="text-gray-500 leading-relaxed">
                Inventario en tiempo real con trazabilidad completa de mermas. 
                Cada gramo de ingrediente queda registrado desde su recepción hasta su uso final, 
                con historial de movimientos y alertas de stock mínimo.
              </p>
            </div>
            <div className="bg-white rounded-3xl border border-gray-100 p-8 hover:shadow-xl hover:shadow-gray-100 transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center mb-6">
                <Users className="text-blue-500" size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Eficiencia</h3>
              <p className="text-gray-500 leading-relaxed">
                Flujo automatizado entre Instructores, Aprendices y Proveedores. 
                Máquina de estados para órdenes de compra, reservas de stock con expiración, 
                y cadena de validación de recepción de tres pasos.
              </p>
            </div>
            <div className="bg-white rounded-3xl border border-gray-100 p-8 hover:shadow-xl hover:shadow-gray-100 transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center mb-6">
                <ShieldCheck className="text-green-500" size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Transparencia</h3>
              <p className="text-gray-500 leading-relaxed">
                Auditoría completa de cada operación. Overrides de stock registrados con razón obligatoria, 
                log de acciones por usuario, y exportación de reportes con formato institucional SENA.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 py-20 lg:py-28">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-12 text-center">¿Cómo funciona?</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { icon: ChefHat, title: 'Instructor', desc: 'Solicita ingredientes por menú o curso, sugiere nuevos menús para aprobación.' },
              { icon: TrendingUp, title: 'Admin', desc: 'Aprueba solicitudes, gestiona órdenes de compra, controla auditoría.' },
              { icon: ClipboardCheck, title: 'Aprendiz', desc: 'Valida recepción de mercancía, reporta novedades y diferencias.' },
              { icon: Users, title: 'Proveedor', desc: 'Acepta órdenes con fecha de entrega, puede modificar cantidades.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-white border border-gray-200 flex items-center justify-center mx-auto mb-4 shadow-sm">
                  <Icon size={28} className="text-brand-500" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">¿Listo para comenzar?</h2>
          <p className="text-gray-500 mb-8">Acceda al sistema con sus credenciales institucionales.</p>
          <Link to="/login" className="inline-flex items-center gap-2 bg-brand-500 text-white px-10 py-4 rounded-2xl font-semibold hover:bg-brand-600 transition-all hover:shadow-lg hover:shadow-brand-200 text-lg">
            Ingresar al Sistema <ArrowRight size={20} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <Logo size={28} />
              <div>
                <p className="text-white font-semibold">SENA — Centro de Comercio y Servicios</p>
                <p className="text-sm">Regional Caldas</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              <a href="https://blogsena.net/caldas/" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                Blog SENA Regional Caldas
              </a>
              <a href="https://www.facebook.com/SENAComunica/" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                Facebook
              </a>
              <a href="https://twitter.com/SENAComunica" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                Twitter
              </a>
              <a href="https://www.instagram.com/senacomunica/" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                Instagram
              </a>
              <Link to="/privacy" className="hover:text-white transition-colors">Privacidad</Link>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-xs text-gray-500">
            © {new Date().getFullYear()} SENA — Servicio Nacional de Aprendizaje. Food Tracker v2.0
          </div>
        </div>
      </footer>
    </div>
  );
}
