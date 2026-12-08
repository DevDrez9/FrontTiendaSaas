import { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Plus, Search, Clock, UtensilsCrossed, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import CheckoutModal from './CheckoutModal';
import AddToCartModal from './AddToCartModal';
import { fixImageUrl } from '../../config/api';
import './Storefront.css';
import './bubbles.css';

const ETIQUETAS_INFO: Record<string, { label: string; emoji: string; bg: string; color: string }> = {
  vegetariano: { label: 'Vegetariano', emoji: '🥗', bg: '#dcfce7', color: '#166534' },
  vegano: { label: 'Vegano', emoji: '🌱', bg: '#d1fae5', color: '#065f46' },
  picante: { label: 'Picante', emoji: '🌶️', bg: '#fee2e2', color: '#991b1b' },
  sin_gluten: { label: 'Sin Gluten', emoji: '🌾', bg: '#fef3c7', color: '#92400e' },
};

function estaDentroDeHorario(apertura?: string | null, cierre?: string | null): boolean {
  if (!apertura || !cierre) return true;
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (apertura <= cierre) {
    return hhmm >= apertura && hhmm <= cierre;
  }
  return hhmm >= apertura || hhmm <= cierre;
}

export default function MenuView({ storeData, productos }: { storeData: any; productos: any[] }) {
  const config = storeData.configWeb;
  const colorPrimario = config?.colorPrimario || '#ea580c';
  const colorSecundario = config?.colorSecundario || '#ffffff';
  const moneda = config?.moneda || 'Bs';

  const { items, getTotal } = useCartStore();
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedProductForCart, setSelectedProductForCart] = useState<any>(null);
  const [categoriaActiva, setCategoriaActiva] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const cerradoPorHorario = !estaDentroDeHorario(storeData.horaApertura, storeData.horaCierre);
  const estaCerrado = Boolean(storeData.cerradoTemporalmente) || cerradoPorHorario;

  const categorias = useMemo(() => {
    const base =
      storeData?.categorias && storeData.categorias.length > 0
        ? [...storeData.categorias]
        : Array.from(
            new Map(productos.filter((p) => p.categoria).map((p) => [p.categoria.id, p.categoria])).values()
          );
    return base.sort((a: any, b: any) => (a.orden ?? 0) - (b.orden ?? 0));
  }, [storeData?.categorias, productos]);

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [categorias]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: direction === 'left' ? -260 : 260, behavior: 'smooth' });
    }
  };

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      const matchCat =
        !categoriaActiva || p.categoriaId === categoriaActiva || p.categoria?.id === categoriaActiva;
      const matchSearch =
        !q ||
        p.nombre?.toLowerCase().includes(q) ||
        p.descripcion?.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [productos, categoriaActiva, busqueda]);

  const secciones = useMemo(() => {
    if (categorias.length === 0) {
      return [{ id: 0, nombre: 'Nuestra Carta', items: productosFiltrados }];
    }
    const grupos = categorias
      .map((cat: any) => ({
        id: cat.id,
        nombre: cat.nombre,
        items: productosFiltrados.filter((p) => (p.categoriaId || p.categoria?.id) === cat.id),
      }))
      .filter((g) => g.items.length > 0);

    const sinCategoria = productosFiltrados.filter((p) => !p.categoriaId && !p.categoria?.id);
    if (sinCategoria.length > 0) {
      grupos.push({ id: -1, nombre: 'Otros Platillos', items: sinCategoria });
    }
    return grupos;
  }, [categorias, productosFiltrados]);

  const totalItems = items.reduce((acc, item) => acc + item.cantidad, 0);
  const tieneBanner = (storeData.plan?.nivel || 0) >= 2;
  const bannerUrl =
    config?.banners?.[0]?.url ||
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=1400';

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#f9fafb' }}>
      {/* Header estilo catálogo */}
      <header className="shadow-sm" style={{ position: 'sticky', top: 0, zIndex: 40, backgroundColor: colorSecundario }}>
        <Link
          to="/#pricing"
          style={{
            display: 'block',
            backgroundColor: colorPrimario,
            color: '#fff',
            textAlign: 'center',
            padding: '0.25rem 0',
            fontSize: '0.75rem',
            textDecoration: 'none',
            fontWeight: 500,
          }}
        >
          Quiero mi menú digital
        </Link>

        <div className="container flex items-center justify-between" style={{ height: '4.75rem', maxWidth: '1280px', margin: '0 auto' }}>
          <div className="flex items-center gap-3">
            {config?.logoUrl ? (
              <img
                src={fixImageUrl(config.logoUrl)}
                alt={storeData.nombre}
                style={{ height: '2.75rem', width: '2.75rem', objectFit: 'cover', borderRadius: '0.5rem' }}
              />
            ) : (
              <div
                style={{
                  height: '2.5rem',
                  width: '2.5rem',
                  borderRadius: '0.5rem',
                  backgroundColor: colorPrimario,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <UtensilsCrossed size={20} />
              </div>
            )}
            <div>
              <h1 className="text-2xl" style={{ color: colorPrimario, fontWeight: 900, letterSpacing: '-0.025em', margin: 0, lineHeight: 1.15 }}>
                {config?.nombreSitio || storeData.nombre}
              </h1>
              {storeData.horaApertura && storeData.horaCierre && (
                <span className="text-xs text-muted flex items-center gap-1 mt-1">
                  <Clock size={12} /> Horario: {storeData.horaApertura} - {storeData.horaCierre}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsCheckoutOpen(true)}
            className="relative flex items-center gap-2"
            style={{ color: colorPrimario, background: 'transparent', border: 'none', cursor: 'pointer' }}
          >
            <ShoppingCart size={24} />
            <span className="font-medium mobile-hidden">Mi Pedido</span>
            {totalItems > 0 && (
              <span
                className="absolute badge badge-danger"
                style={{ top: '-0.5rem', right: '-0.5rem', padding: '0.1rem 0.4rem', fontSize: '0.7rem' }}
              >
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Banner Hero (Avanzado / Profesional) */}
      {tieneBanner && (
        <section className="relative overflow-hidden" style={{ backgroundColor: '#111827' }}>
          <div
            style={{
              height: '280px',
              backgroundImage: `linear-gradient(to top, rgba(17,24,39,0.75) 0%, rgba(17,24,39,0.2) 60%), url(${bannerUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              display: 'flex',
              alignItems: 'flex-end',
            }}
          >
            <div className="container py-6" style={{ maxWidth: '1280px', margin: '0 auto', color: '#fff' }}>
              <h2 className="text-3xl font-bold" style={{ color: '#fff', margin: 0 }}>
                {storeData.nombre}
              </h2>
              {storeData.descripcion && (
                <p className="text-sm mt-2" style={{ color: '#e5e7eb', maxWidth: '640px', marginBottom: 0 }}>
                  {storeData.descripcion}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Categorías en burbujas (igual que el catálogo) */}
      {categorias.length > 0 && (
        <div className="category-bubbles-wrapper" style={{ backgroundColor: colorSecundario }}>
          <div className="category-bubbles-nav">
            {canScrollLeft && (
              <button
                type="button"
                className="category-scroll-btn left"
                onClick={() => handleScroll('left')}
                aria-label="Anterior categoría"
              >
                <ChevronLeft size={20} />
              </button>
            )}

            <div
              ref={scrollRef}
              onScroll={checkScroll}
              className="category-bubbles-container no-scrollbar"
            >
              <button
                onClick={() => setCategoriaActiva(null)}
                className="category-bubble"
                style={{
                  backgroundColor: categoriaActiva === null ? colorPrimario : '#fff',
                  color: categoriaActiva === null ? '#fff' : '#4b5563',
                  border: `2px solid ${categoriaActiva === null ? colorPrimario : '#e5e7eb'}`,
                }}
              >
                Todo el Menú
              </button>
              {categorias.map((cat: any) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoriaActiva(cat.id)}
                  className="category-bubble"
                  style={{
                    backgroundColor: categoriaActiva === cat.id ? colorPrimario : '#fff',
                    color: categoriaActiva === cat.id ? '#fff' : '#4b5563',
                    border: `2px solid ${categoriaActiva === cat.id ? colorPrimario : '#e5e7eb'}`,
                  }}
                >
                  {cat.nombre}
                </button>
              ))}
            </div>

            {canScrollRight && (
              <button
                type="button"
                className="category-scroll-btn right"
                onClick={() => handleScroll('right')}
                aria-label="Siguiente categoría"
              >
                <ChevronRight size={20} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="container flex-1 py-8" style={{ maxWidth: '1280px', margin: '0 auto', width: '100%' }}>
        {estaCerrado && (
          <div
            className="mb-6 p-4 flex items-center gap-2"
            style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '0.75rem',
              color: '#991b1b',
              fontSize: '0.95rem',
            }}
          >
            <AlertCircle size={18} />
            <span>
              {storeData.cerradoTemporalmente
                ? 'Este local se encuentra cerrado temporalmente y no recibe pedidos en este momento.'
                : `Fuera de horario de atención (${storeData.horaApertura} - ${storeData.horaCierre}).`}
            </span>
          </div>
        )}

        {/* Buscador */}
        <div className="mb-8" style={{ maxWidth: '420px' }}>
          <div className="relative">
            <Search
              size={16}
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Buscar platillo o bebida..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{ paddingLeft: '2.4rem', backgroundColor: '#fff' }}
            />
          </div>
        </div>

        {secciones.length === 0 || productosFiltrados.length === 0 ? (
          <div className="text-center py-12 text-muted">
            <UtensilsCrossed className="mx-auto mb-3" size={56} style={{ opacity: 0.25, display: 'block' }} />
            <h2 className="text-xl font-semibold mb-1">Menú vacío</h2>
            <p className="text-sm">No se encontraron platillos disponibles.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {secciones.map((sec) => (
              <section key={sec.id}>
                <div className="flex justify-between items-end mb-6 pb-3 border-b">
                  <h2 className="text-2xl font-bold text-main" style={{ margin: 0 }}>
                    {sec.nombre}
                  </h2>
                </div>

                <div className="products-grid gap-6">
                  {sec.items.map((p: any) => {
                    const agotado = p.disponible === false;
                    const tieneOferta = p.enOferta && Number(p.precioOferta) > 0;
                    const precioFinal = tieneOferta ? p.precioOferta : p.precio;
                    const etiquetas: string[] = Array.isArray(p.etiquetas) ? p.etiquetas : [];

                    return (
                      <div
                        key={p.id}
                        className="card store-product-card flex flex-col overflow-hidden"
                        style={{ opacity: agotado ? 0.65 : 1 }}
                      >
                        <div className="store-image-wrapper bg-gray-50" style={{ aspectRatio: '4/3' }}>
                          {p.imagenUrl ? (
                            <img
                              src={fixImageUrl(p.imagenUrl)}
                              alt={p.nombre}
                              className="w-full h-full"
                              style={{ objectFit: 'cover' }}
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-muted gap-2">
                              <UtensilsCrossed size={32} style={{ opacity: 0.3 }} />
                              <span className="text-xs">Sin imagen</span>
                            </div>
                          )}

                          {agotado ? (
                            <span
                              className="absolute badge badge-danger"
                              style={{ top: '10px', left: '10px' }}
                            >
                              AGOTADO
                            </span>
                          ) : tieneOferta ? (
                            <span
                              className="absolute badge"
                              style={{ top: '10px', left: '10px', backgroundColor: '#f59e0b', color: '#fff' }}
                            >
                              PROMO
                            </span>
                          ) : null}
                        </div>

                        <div className="p-4 flex flex-col flex-1">
                          <h3 className="font-bold text-lg mb-1" style={{ margin: '0 0 0.35rem 0' }}>
                            {p.nombre}
                          </h3>

                          {p.descripcion && (
                            <p
                              className="text-sm text-muted mb-3"
                              style={{
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                margin: '0 0 0.75rem 0',
                              }}
                            >
                              {p.descripcion}
                            </p>
                          )}

                          {etiquetas.length > 0 && (
                            <div className="flex gap-1 flex-wrap mb-3">
                              {etiquetas.map((et) => {
                                const info = ETIQUETAS_INFO[et];
                                if (!info) return null;
                                return (
                                  <span
                                    key={et}
                                    style={{
                                      fontSize: '0.7rem',
                                      backgroundColor: info.bg,
                                      color: info.color,
                                      padding: '0.15rem 0.45rem',
                                      borderRadius: '999px',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {info.emoji} {info.label}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex items-center justify-between mt-auto pt-3 border-t">
                            <div>
                              {tieneOferta && (
                                <span
                                  className="text-xs text-muted block"
                                  style={{ textDecoration: 'line-through' }}
                                >
                                  {moneda} {Number(p.precio).toFixed(2)}
                                </span>
                              )}
                              <span className="font-bold text-lg" style={{ color: colorPrimario }}>
                                {moneda} {Number(precioFinal).toFixed(2)}
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={agotado || estaCerrado}
                              onClick={() => setSelectedProductForCart(p)}
                              className="btn btn-primary"
                              style={{
                                backgroundColor: agotado || estaCerrado ? '#e5e7eb' : colorPrimario,
                                color: agotado || estaCerrado ? '#9ca3af' : '#fff',
                                border: 'none',
                                borderRadius: '999px',
                                padding: '0.45rem 0.9rem',
                                fontSize: '0.85rem',
                                cursor: agotado || estaCerrado ? 'not-allowed' : 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                              }}
                            >
                              <Plus size={16} />
                              {agotado ? 'Agotado' : 'Agregar'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto" style={{ backgroundColor: '#111827', color: '#d1d5db', padding: '3rem 0 1.5rem' }}>
        <div className="container grid gap-8" style={{ maxWidth: '1280px', margin: '0 auto', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
          <div>
            <h3 className="text-xl font-bold mb-4" style={{ color: '#fff', margin: '0 0 1rem 0' }}>
              {config?.nombreSitio || storeData.nombre}
            </h3>
            <p className="text-sm" style={{ color: '#9ca3af', margin: 0 }}>
              {storeData.descripcion || 'Menú digital interactivo.'}
            </p>
          </div>
          <div>
            <h4 className="font-bold mb-4" style={{ color: '#fff', margin: '0 0 1rem 0' }}>¿Quieres tu propio menú digital?</h4>
            <p className="text-sm mb-4" style={{ color: '#9ca3af' }}>Crea tu carta digital con QR y pedidos en minutos.</p>
            <a
              href="/#pricing"
              className="btn btn-primary"
              style={{ display: 'inline-block', textDecoration: 'none', backgroundColor: colorPrimario, color: '#ffffff' }}
            >
              Crea tu menú digital
            </a>
          </div>
        </div>
        <div className="container mt-8 pt-8 text-sm text-center" style={{ maxWidth: '1280px', margin: '2rem auto 0', borderTop: '1px solid #1f2937', color: '#9ca3af', paddingTop: '1.5rem' }}>
          &copy; {new Date().getFullYear()} {config?.nombreSitio || storeData.nombre}. Todos los derechos reservados.
        </div>
      </footer>

      {/* Floating Cart en móvil */}
      {totalItems > 0 && (
        <div className="store-floating-cart">
          <div>
            <div className="text-sm text-muted">
              {totalItems} {totalItems === 1 ? 'ítem' : 'ítems'}
            </div>
            <div className="font-bold text-lg">
              {moneda} {getTotal().toFixed(2)}
            </div>
          </div>
          <button
            onClick={() => setIsCheckoutOpen(true)}
            className="btn btn-primary rounded-full"
            style={{ backgroundColor: colorPrimario }}
          >
            Ver Pedido
          </button>
        </div>
      )}

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        colorPrimario={colorPrimario}
        whatsapp={config?.whatsapp}
        moneda={moneda}
        esMenuDigital={true}
        aceptaMesa={storeData.aceptaMesa ?? false}
        aceptaParaLlevar={storeData.aceptaParaLlevar ?? false}
        aceptaDelivery={storeData.aceptaDelivery ?? false}
      />

      <AddToCartModal
        isOpen={!!selectedProductForCart}
        onClose={() => setSelectedProductForCart(null)}
        producto={selectedProductForCart}
        tiendaId={storeData.id}
        moneda={moneda}
      />
    </div>
  );
}
