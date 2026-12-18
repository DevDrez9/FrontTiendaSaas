import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import './Auth.css';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialTipo = searchParams.get('tipo') === 'MENU_DIGITAL' ? 'MENU_DIGITAL' : 'CATALOGO';
  const [tipo, setTipo] = useState<'CATALOGO' | 'MENU_DIGITAL'>(initialTipo);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAuth = useAuthStore(state => state.setAuth);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/auth/register`, {
        email,
        password,
        nombre,
        tipo
      });

      const { access_token, user, suscripcionActiva } = response.data;
      setAuth(access_token, user, !!suscripcionActiva);

      // Sin suscripción pagada no se entra al panel
      navigate(suscripcionActiva ? '/dashboard' : '/pagar-suscripcion', { replace: true });
    } catch (err: any) {
      const m = err.response?.data?.message;
      setError((Array.isArray(m) ? m[0] : m) || 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-bg-shape1"></div>
      <div className="auth-bg-shape2"></div>

      <div className="auth-left">
        <h1 className="text-4xl mb-4 text-center">Únete a micatalogo</h1>
        <p className="text-lg text-center" style={{ opacity: 0.9, maxWidth: '400px' }}>
          {tipo === 'MENU_DIGITAL'
            ? 'Crea tu menú digital con QR en minutos y recibe pedidos en mesa, para llevar o delivery.'
            : 'Crea tu tienda en línea en minutos y comienza a vender a todo el mundo de inmediato.'}
        </p>
      </div>

      <div className="auth-right">
        <div className="glass-panel auth-glass-container animate-slide-up">
          <div className="mb-6">
            <h2 className="auth-title">Crea tu cuenta</h2>
            <p className="auth-subtitle">Completa tus datos y obtén <strong>1 mes de prueba gratis</strong></p>
          </div>

          <form onSubmit={handleRegister} className="flex flex-col gap-4">
            {error && <div className="error-message animate-fade-in">{error}</div>}

            <div className="form-group m-0">
              <label className="form-label">¿Qué tipo de negocio vas a crear?</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setTipo('CATALOGO')}
                  className={`btn ${tipo === 'CATALOGO' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.6rem 0.75rem', fontSize: '0.85rem' }}
                >
                  🛍️ Tienda / Catálogo
                </button>
                <button
                  type="button"
                  onClick={() => setTipo('MENU_DIGITAL')}
                  className={`btn ${tipo === 'MENU_DIGITAL' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.6rem 0.75rem', fontSize: '0.85rem' }}
                >
                  🍽️ Menú Digital
                </button>
              </div>
            </div>
            
            <div className="form-group m-0">
              <label className="form-label">{tipo === 'MENU_DIGITAL' ? 'Nombre de tu Restaurante o Local' : 'Nombre de tu Comercio o Responsable'}</label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="form-input"
                placeholder={tipo === 'MENU_DIGITAL' ? 'Restaurante Sabores del Valle' : 'Mi Super Tienda'}
              />
            </div>

            <div className="form-group m-0">
              <label className="form-label">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                placeholder="ejemplo@correo.com"
              />
            </div>

            <div className="form-group m-0">
              <label className="form-label">Contraseña</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                minLength={6}
                placeholder="••••••••"
              />
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary w-full mt-4">
              {loading ? 'Registrando...' : 'Registrarse'}
            </button>
          </form>

          <div className="auth-footer">
            ¿Ya tienes cuenta? <Link to="/login" className="auth-link">Inicia sesión</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
