import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import useAuthStore from '../stores/authStore';
import Logo from '../components/Logo';
import { ROLE_HOME } from '../utils/constants';
import { LogIn, ArrowLeft, Mail } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState('');
  const { login, error, loading, role } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      navigate(ROLE_HOME[role] || '/');
    } catch (_) {}
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setResetError('');
    if (!email.trim()) { setResetError('Ingrese su correo electrónico.'); return; }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetSent(true);
    } catch (err) {
      setResetError(err.code === 'auth/user-not-found' ? 'No existe una cuenta con este correo.' : 'Error al enviar el correo. Intente de nuevo.');
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Logo size={64} className="mx-auto mb-4" />
          <h1 className="text-2xl font-semibold text-gray-800">Food Tracker</h1>
          <p className="text-sm text-gray-500 mt-1">Restaurante Académico SENA</p>
        </div>

        <div className="card">
          {mode === 'login' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email">Correo electrónico</label>
                <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@sena.edu.co" required className="w-full" />
              </div>
              <div>
                <label htmlFor="password">Contraseña</label>
                <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required className="w-full" />
              </div>
              {error && <p className="text-sm text-red-500 bg-red-50 rounded-lg p-2">Credenciales incorrectas. Intente de nuevo.</p>}
              <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
                <LogIn size={16} />{loading ? 'Ingresando...' : 'Ingresar'}
              </button>
              <button type="button" onClick={() => { setMode('reset'); setResetSent(false); setResetError(''); }} className="w-full text-sm text-brand-600 hover:text-brand-700 hover:underline text-center pt-1">
                ¿Olvidó su contraseña?
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <button onClick={() => setMode('login')} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
                <ArrowLeft size={14} /> Volver al login
              </button>
              <h2 className="font-semibold text-gray-800">Recuperar contraseña</h2>
              {resetSent ? (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-green-800">
                  <div className="flex items-center gap-2 mb-1"><Mail size={18} className="text-green-600" /><span className="font-medium">Correo enviado</span></div>
                  <p>Revise su bandeja de entrada en <strong>{email}</strong>. Siga las instrucciones para restablecer su contraseña.</p>
                  <p className="mt-2 text-xs text-green-600">Si no lo encuentra, revise la carpeta de spam.</p>
                </div>
              ) : (
                <form onSubmit={handleReset} className="space-y-4">
                  <p className="text-sm text-gray-500">Ingrese su correo y le enviaremos un enlace para restablecer su contraseña.</p>
                  <div><label htmlFor="resetEmail">Correo electrónico</label><input id="resetEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@sena.edu.co" required className="w-full" /></div>
                  {resetError && <p className="text-sm text-red-500 bg-red-50 rounded-lg p-2">{resetError}</p>}
                  <button type="submit" className="btn-primary w-full justify-center"><Mail size={16} /> Enviar enlace de recuperación</button>
                </form>
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-gray-400 text-center mt-6">© {new Date().getFullYear()} SENA — Food Tracker v2.0</p>
      </div>
    </div>
  );
}
