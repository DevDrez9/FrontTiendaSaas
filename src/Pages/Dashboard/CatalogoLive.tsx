import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Play,
  Pause,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  RefreshCw,
  ArrowLeft,
  Package,
  Gauge,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { fixImageUrl } from '../../config/api';
import { tieneSuscripcionActiva } from '../../utils/suscripcion';
import './CatalogoLive.css';

type SpeedPreset = 'slow' | 'normal' | 'fast';

const SPEED_PX_PER_SEC: Record<SpeedPreset, number> = {
  slow: 55,
  normal: 95,
  fast: 155,
};

const SPEED_LABELS: Record<SpeedPreset, string> = {
  slow: 'Lento',
  normal: 'Normal',
  fast: 'Rápido',
};

export default function CatalogoLive() {
  const { token, user, logout, setSuscripcionActiva } = useAuthStore();
  const navigate = useNavigate();

  const [storeData, setStoreData] = useState<any>(null);
  const [productos, setProductos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Controles de reproducción para TV / Live
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<SpeedPreset>('normal');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [repeatCount, setRepeatCount] = useState(1);

  const fetchAllProducts = useCallback(async (tiendaId: number) => {
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    let all: any[] = [];
    let currentPage = 1;
    let totalPages = 1;

    do {
      const res = await axios.get(`${baseUrl}/producto/tienda/${tiendaId}?page=${currentPage}&limit=100`);
      const batch = res.data?.data || [];
      all = all.concat(batch);
      totalPages = res.data?.meta?.pages || 1;
      currentPage += 1;
    } while (currentPage <= totalPages);

    return all.filter((p) => p.disponible !== false);
  }, []);

  const loadCatalogo = useCallback(async (silent = false) => {
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }

    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const resStores = await axios.get(`${baseUrl}/tiendas`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const tienda = resStores.data?.[0];
      const activa = tieneSuscripcionActiva(tienda, user?.rol);
      setSuscripcionActiva(activa);

      if (!activa) {
        navigate('/pagar-suscripcion', { replace: true });
        return;
      }

      setStoreData(tienda);

      if (tienda?.id) {
        const items = await fetchAllProducts(tienda.id);
        setProductos(items);
      }
    } catch (err: any) {
      console.error(err);
      if (err.response?.status === 401) {
        logout();
        navigate('/login', { replace: true });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, user?.rol, navigate, logout, setSuscripcionActiva, fetchAllProducts]);

  useEffect(() => {
    loadCatalogo(false);
    // Actualizar silenciosamente cada 5 minutos por si el vendedor cambia precios durante el live
    const interval = window.setInterval(() => {
      loadCatalogo(true);
    }, 5 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [loadCatalogo]);

  // Calcular cuántas repeticiones hacen falta para que un ciclo supere el ancho de pantalla (incluso en TV 4K con pocos productos)
  useEffect(() => {
    const computeRepeats = () => {
      if (!productos.length) {
        setRepeatCount(1);
        return;
      }
      // Estimación conservadora del ancho mínimo de cada card (~260px)
      const minCardWidth = 260;
      const needed = Math.ceil((window.innerWidth * 1.2) / (productos.length * minCardWidth));
      setRepeatCount(Math.max(1, needed));
    };

    computeRepeats();
    window.addEventListener('resize', computeRepeats);
    return () => window.removeEventListener('resize', computeRepeats);
  }, [productos.length]);

  // Animación GPU 60fps para scroll horizontal infinito
  useEffect(() => {
    let animId: number;

    const tick = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      if (isPlaying && setRef.current && trackRef.current && productos.length > 0) {
        const setWidth = setRef.current.offsetWidth;
        if (setWidth > 0) {
          offsetRef.current += SPEED_PX_PER_SEC[speed] * dt;
          if (offsetRef.current >= setWidth) {
            offsetRef.current -= setWidth;
          }
          trackRef.current.style.transform = `translate3d(-${offsetRef.current}px, 0, 0)`;
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      lastTimeRef.current = null;
    };
  }, [isPlaying, speed, productos.length, repeatCount]);

  // Ocultar barra de controles tras 3 segundos de inactividad del mouse
  const showControlsTemporarily = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 3000);
  }, []);

  useEffect(() => {
    showControlsTemporarily();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [showControlsTemporarily]);

  // Sincronizar estado de pantalla completa y atajos de teclado (Espacio = play/pause, F = fullscreen)
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
        showControlsTemporarily();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showControlsTemporarily]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && rootRef.current) {
        await rootRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('No se pudo cambiar a pantalla completa:', err);
    }
  };

  const cycleSpeed = () => {
    setSpeed((prev) => (prev === 'slow' ? 'normal' : prev === 'normal' ? 'fast' : 'slow'));
  };

  const renderSet = (setKey: string) => {
    const repeatedItems: any[] = [];
    for (let r = 0; r < repeatCount; r++) {
      productos.forEach((p, idx) => {
        repeatedItems.push({ p, key: `${setKey}-${r}-${p.id}-${idx}` });
      });
    }

    const moneda = storeData?.configWeb?.moneda || 'Bs';
    const accentColor = storeData?.configWeb?.colorPrimario || '#3b82f6';

    return (
      <div className="live-tv-set" ref={setKey === 'a' ? setRef : undefined}>
        {repeatedItems.map(({ p, key }) => {
          const imgUrl = p.imagenUrl || p.imagenes?.[0]?.url;
          const hasOffer = Boolean(p.enOferta && p.precioOferta);

          return (
            <article key={key} className="live-tv-card">
              <div className="live-tv-image-box">
                {imgUrl ? (
                  <img
                    src={fixImageUrl(imgUrl)}
                    alt={p.nombre}
                    className="live-tv-image"
                    loading="eager"
                    decoding="async"
                  />
                ) : (
                  <div className="live-tv-no-image">
                    <Package size={56} />
                    <span>Sin imagen</span>
                  </div>
                )}

                {hasOffer && <span className="live-tv-tag offer">OFERTA</span>}
                {!hasOffer && p.esNuevo && <span className="live-tv-tag new">NUEVO</span>}
              </div>

              <div className="live-tv-card-body">
                <h2 className="live-tv-product-name">{p.nombre}</h2>
                <div className="live-tv-price-row">
                  {hasOffer ? (
                    <>
                      <span className="live-tv-price" style={{ color: theme === 'dark' ? '#f87171' : '#dc2626' }}>
                        {moneda} {p.precioOferta}
                      </span>
                      <span className="live-tv-old-price">
                        {moneda} {p.precio}
                      </span>
                    </>
                  ) : (
                    <span
                      className="live-tv-price"
                      style={{ color: theme === 'dark' ? '#ffffff' : accentColor }}
                    >
                      {moneda} {p.precio}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  if (!token) return null;

  const isMenu = storeData?.tipo === 'MENU_DIGITAL';
  const accentColor = storeData?.configWeb?.colorPrimario || '#3b82f6';

  return (
    <div
      ref={rootRef}
      className={`live-tv-root theme-${theme} ${!controlsVisible ? 'cursor-hidden' : ''}`}
      onMouseMove={showControlsTemporarily}
      onTouchStart={showControlsTemporarily}
    >
      {/* Header con marca de la tienda */}
      <header className="live-tv-header">
        <div className="live-tv-brand">
          {storeData?.configWeb?.logoUrl && (
            <img
              src={fixImageUrl(storeData.configWeb.logoUrl)}
              alt={storeData.nombre}
              className="live-tv-logo"
            />
          )}
          <div className="live-tv-title-group">
            <h1 className="live-tv-store-name">{storeData?.nombre || 'Catálogo Live'}</h1>
            <p className="live-tv-subtitle">
              {productos.length > 0
                ? `${productos.length} ${isMenu ? 'platillos' : 'productos'} disponibles`
                : 'Vista para TV y transmisiones en vivo'}
            </p>
          </div>
        </div>

        <div className="live-tv-badge" style={!isPlaying ? { opacity: 0.6 } : undefined}>
          <span className="live-tv-dot" />
          <span>{isPlaying ? 'Catálogo Live' : 'Pausado'}</span>
        </div>
      </header>

      {/* Escenario principal */}
      {loading ? (
        <div className="live-tv-center">
          <RefreshCw size={44} className="animate-spin" style={{ color: accentColor }} />
          <p style={{ fontSize: '1.25rem', opacity: 0.8 }}>Cargando Catálogo Live...</p>
        </div>
      ) : productos.length === 0 ? (
        <div className="live-tv-center">
          <Package size={64} style={{ opacity: 0.45 }} />
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0 }}>
            No hay {isMenu ? 'platillos' : 'productos'} disponibles
          </h2>
          <p style={{ opacity: 0.7, maxWidth: '420px' }}>
            Agrega {isMenu ? 'platillos a tu menú' : 'productos a tu catálogo'} desde el panel para mostrarlos aquí en tu TV o live.
          </p>
        </div>
      ) : (
        <main className="live-tv-stage" aria-label="Catálogo Live en scroll horizontal">
          <div className="live-tv-track" ref={trackRef}>
            {renderSet('a')}
            {renderSet('b')}
          </div>
        </main>
      )}

      {/* Controles flotantes (auto-ocultables) */}
      <div className={`live-tv-controls ${!controlsVisible ? 'hidden' : ''}`}>
        <Link to="/dashboard" className="live-tv-ctrl-btn" title="Volver al Panel">
          <ArrowLeft size={16} />
          <span>Panel</span>
        </Link>

        <div className="live-tv-ctrl-divider" />

        <button
          type="button"
          className="live-tv-ctrl-btn active"
          onClick={() => setIsPlaying((p) => !p)}
          title="Reproducir / Pausar (Espacio)"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          <span>{isPlaying ? 'Pausar' : 'Reanudar'}</span>
        </button>

        <button
          type="button"
          className="live-tv-ctrl-btn"
          onClick={cycleSpeed}
          title="Cambiar velocidad"
        >
          <Gauge size={16} />
          <span>{SPEED_LABELS[speed]}</span>
        </button>

        <button
          type="button"
          className="live-tv-ctrl-btn"
          onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          title="Cambiar tema"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
        </button>

        <button
          type="button"
          className="live-tv-ctrl-btn"
          onClick={() => loadCatalogo(true)}
          disabled={refreshing}
          title="Actualizar productos"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
        </button>

        <button
          type="button"
          className="live-tv-ctrl-btn"
          onClick={toggleFullscreen}
          title="Pantalla completa (F)"
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          <span>{isFullscreen ? 'Salir' : 'Pantalla TV'}</span>
        </button>
      </div>
    </div>
  );
}
