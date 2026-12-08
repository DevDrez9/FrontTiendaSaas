import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import './Dashboard.css';
import DominioTiendaCard from './DominioTiendaCard';
import QrTiendaCard from './QrTiendaCard';
import TelefonoInput from '../../Componentes/TelefonoInput';
import { normalizarTelefono } from '../../utils/paises';

// Mismos formatos y tamaño que acepta el backend en /upload/image
const FORMATOS_IMAGEN = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_IMAGEN_MB = 5;
interface TiendaConfigurable {
  id: number;
  nombre: string;
  descripcion: string | null;
  dominio: string;
  ciudad: string | null;
  tipo?: 'CATALOGO' | 'MENU_DIGITAL';
  aceptaMesa?: boolean;
  aceptaParaLlevar?: boolean;
  aceptaDelivery?: boolean;
  horaApertura?: string | null;
  horaCierre?: string | null;
  cerradoTemporalmente?: boolean;
  configWebId: number | null;
  plan?: { nivel: number } | null;
}

interface ConfiguracionWeb {
  id: number;
  colorPrimario: string;
  colorSecundario: string;
  whatsapp: string | null;
  moneda?: string;
  banners?: { id: number; url: string }[];
}

const validarImagen = (f: File): string | null => {
  if (!FORMATOS_IMAGEN.includes(f.type)) return `"${f.name}" no es un formato permitido (usa JPG, PNG, WEBP, GIF o AVIF).`;
  if (f.size > MAX_IMAGEN_MB * 1024 * 1024) return `"${f.name}" pesa más de ${MAX_IMAGEN_MB} MB.`;
  return null;
};


export default function ConfiguracionDashboard() {
  const { token } = useAuthStore();
  const [storeData, setStoreData] = useState<TiendaConfigurable | null>(null);
  const [configWeb, setConfigWeb] = useState<ConfiguracionWeb | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [autoSaveError, setAutoSaveError] = useState<string | null>(null);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const tiendaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const configTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  const marcarGuardado = () => {
    setAutoSaveState('saved');
    setAutoSaveError(null);
    if (savedBadgeTimerRef.current) clearTimeout(savedBadgeTimerRef.current);
    savedBadgeTimerRef.current = setTimeout(() => setAutoSaveState('idle'), 2500);
  };

  const manejarErrorGuardado = (err: unknown) => {
    console.error(err);
    const msg = axios.isAxiosError<{ message?: string | string[] }>(err)
      ? err.response?.data?.message
      : undefined;
    setAutoSaveState('error');
    setAutoSaveError(Array.isArray(msg) ? msg.join(' · ') : msg || 'Error al guardar');
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get<TiendaConfigurable[]>(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/tiendas`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const miTienda = res.data[0];
        setStoreData(miTienda ?? null);
        
        if (miTienda?.configWebId) {
          const resConfig = await axios.get<ConfiguracionWeb>(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/config-web/${miTienda.configWebId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setConfigWeb(resConfig.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  useEffect(() => {
    return () => {
      if (tiendaTimerRef.current) clearTimeout(tiendaTimerRef.current);
      if (configTimerRef.current) clearTimeout(configTimerRef.current);
      if (savedBadgeTimerRef.current) clearTimeout(savedBadgeTimerRef.current);
    };
  }, []);

  const guardarTienda = async (data: TiendaConfigurable) => {
    setAutoSaveState('saving');
    try {
      await axios.patch(`${API_URL}/tiendas/${data.id}`, {
        nombre: data.nombre,
        descripcion: data.descripcion,
        ciudad: data.ciudad,
        aceptaMesa: data.aceptaMesa ?? true,
        aceptaParaLlevar: data.aceptaParaLlevar ?? true,
        aceptaDelivery: data.aceptaDelivery ?? true,
        horaApertura: data.horaApertura || undefined,
        horaCierre: data.horaCierre || undefined,
        cerradoTemporalmente: data.cerradoTemporalmente ?? false,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (configWeb) {
        await axios.patch(`${API_URL}/config-web/${configWeb.id}`, {
          nombreSitio: data.nombre,
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      marcarGuardado();
    } catch (err) {
      manejarErrorGuardado(err);
    }
  };

  const guardarConfigWeb = async (cfg: ConfiguracionWeb, nombreSitio: string) => {
    setAutoSaveState('saving');
    try {
      await axios.patch(`${API_URL}/config-web/${cfg.id}`, {
        nombreSitio,
        colorPrimario: cfg.colorPrimario,
        colorSecundario: cfg.colorSecundario,
        whatsapp: normalizarTelefono(cfg.whatsapp || ''),
        moneda: cfg.moneda,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      marcarGuardado();
    } catch (err) {
      manejarErrorGuardado(err);
    }
  };

  const actualizarTienda = (patch: Partial<TiendaConfigurable>, inmediato = false) => {
    if (!storeData) return;
    const next = { ...storeData, ...patch };
    setStoreData(next);
    if (tiendaTimerRef.current) clearTimeout(tiendaTimerRef.current);
    if (inmediato) {
      void guardarTienda(next);
    } else {
      tiendaTimerRef.current = setTimeout(() => {
        void guardarTienda(next);
      }, 600);
    }
  };

  const actualizarConfigWeb = (patch: Partial<ConfiguracionWeb>, inmediato = false) => {
    if (!configWeb || !storeData) return;
    const next = { ...configWeb, ...patch };
    setConfigWeb(next);
    if (configTimerRef.current) clearTimeout(configTimerRef.current);
    if (inmediato) {
      void guardarConfigWeb(next, storeData.nombre);
    } else {
      configTimerRef.current = setTimeout(() => {
        void guardarConfigWeb(next, storeData.nombre);
      }, 450);
    }
  };

  const subirBannerInmediato = async (file: File) => {
    if (!storeData || !configWeb) return;
    setIsUploadingBanner(true);
    setAutoSaveState('saving');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('productoNombre', 'banner');
      formData.append('tiendaId', storeData.id.toString());

      const uploadRes = await axios.post(`${API_URL}/upload/image`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const uploadedUrl = uploadRes.data.url;

      if (configWeb.banners && configWeb.banners.length > 0) {
        const bannerId = configWeb.banners[0].id;
        await axios.patch(`${API_URL}/config-web/banners/${bannerId}`, {
          url: uploadedUrl
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setConfigWeb({
          ...configWeb,
          banners: [{ ...configWeb.banners[0], url: uploadedUrl }, ...configWeb.banners.slice(1)],
        });
      } else {
        const created = await axios.post(`${API_URL}/config-web/${configWeb.id}/banners`, {
          url: uploadedUrl,
          orden: 0
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setConfigWeb({
          ...configWeb,
          banners: [created.data],
        });
      }
      marcarGuardado();
    } catch (err) {
      manejarErrorGuardado(err);
    } finally {
      setIsUploadingBanner(false);
    }
  };

  if (loading) return <div className="p-8 text-muted">Cargando...</div>;
  if (!storeData || !configWeb) return <div className="p-8 text-muted">No se encontró la configuración.</div>;

  return (
    <div className="p-8">
      <div className="mb-8">
        <QrTiendaCard
          nombreTienda={storeData.nombre}
          dominio={storeData.dominio}
          colorPrimario={configWeb.colorPrimario}
          esMenu={storeData.tipo === 'MENU_DIGITAL'}
          aceptaMesa={storeData.tipo === 'MENU_DIGITAL' && (storeData.aceptaMesa ?? true)}
        />
      </div>
      <DominioTiendaCard
        tiendaId={storeData.id}
        dominioActual={storeData.dominio}
        onCambiado={(dominio) => setStoreData({ ...storeData, dominio })}
      />
      <div className="card p-8 max-w-2xl">
        <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
          <h2 className="text-2xl font-bold m-0">
            {storeData.tipo === 'MENU_DIGITAL' ? 'Configuración del Menú Digital' : 'Configuración de Tienda'}
          </h2>
          {autoSaveState === 'saving' && (
            <span className="badge badge-neutral">Guardando cambios...</span>
          )}
          {autoSaveState === 'saved' && (
            <span className="badge badge-success">Guardado automáticamente ✓</span>
          )}
          {autoSaveState === 'error' && (
            <span className="badge badge-danger">{autoSaveError || 'Error al guardar'}</span>
          )}
        </div>
        
        <div className="flex-col gap-6" style={{ display: 'flex' }}>
          <div className="form-group mb-0">
            <label className="form-label">
              {storeData.tipo === 'MENU_DIGITAL' ? 'Nombre del Restaurante' : 'Nombre de la Tienda'}
            </label>
            <input 
              type="text" 
              className="form-input"
              value={storeData.nombre}
              onChange={(e) => actualizarTienda({ nombre: e.target.value })}
              required
            />
          </div>

          <div className="form-group mb-0">
            <label className="form-label">Descripción corta</label>
            <textarea 
              className="form-input"
              value={storeData.descripcion || ''}
              onChange={(e) => actualizarTienda({ descripcion: e.target.value })}
              rows={3}
            />
          </div>

          <div className="form-group mb-0">
            <label className="form-label">Ciudad</label>
            <input 
              type="text" 
              className="form-input"
              value={storeData.ciudad || ''}
              onChange={(e) => actualizarTienda({ ciudad: e.target.value })}
              placeholder="Ej. La Paz, Santa Cruz, Madrid"
            />
          </div>

          {storeData.tipo === 'MENU_DIGITAL' && (
            <div className="form-group mb-0 border-t pt-4 mt-2">
              <h3 className="text-lg font-bold mb-3">Servicios y Horarios del Restaurante</h3>
              <p className="text-xs text-muted mb-3">
                Elige qué modalidades estarán habilitadas para tus clientes al confirmar un pedido.
              </p>
              <div className="flex flex-col gap-3" style={{ backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '0.5rem' }}>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={storeData.aceptaMesa ?? true}
                      onChange={(e) => actualizarTienda({ aceptaMesa: e.target.checked }, true)}
                    />
                    Pedidos en mesa
                  </label>
                  <label className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={storeData.aceptaParaLlevar ?? true}
                      onChange={(e) => actualizarTienda({ aceptaParaLlevar: e.target.checked }, true)}
                    />
                    Para llevar
                  </label>
                  <label className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={storeData.aceptaDelivery ?? true}
                      onChange={(e) => actualizarTienda({ aceptaDelivery: e.target.checked }, true)}
                    />
                    Delivery
                  </label>
                </div>

                <div className="flex flex-wrap gap-4">
                  <div style={{ flex: 1, minWidth: '140px' }}>
                    <label className="form-label text-xs">Hora Apertura</label>
                    <input
                      type="time"
                      className="form-input"
                      value={storeData.horaApertura || ''}
                      onChange={(e) => actualizarTienda({ horaApertura: e.target.value }, true)}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: '140px' }}>
                    <label className="form-label text-xs">Hora Cierre</label>
                    <input
                      type="time"
                      className="form-input"
                      value={storeData.horaCierre || ''}
                      onChange={(e) => actualizarTienda({ horaCierre: e.target.value }, true)}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm font-medium text-danger" style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={storeData.cerradoTemporalmente ?? false}
                    onChange={(e) => actualizarTienda({ cerradoTemporalmente: e.target.checked }, true)}
                  />
                  Pausar pedidos (Cerrado temporalmente)
                </label>
              </div>
            </div>
          )}

          <div className="form-group mb-0 border-t pt-4 mt-2">
            <h3 className="text-lg font-bold mb-4">Datos de Contacto y Diseño</h3>
            
            <div className="mb-4">
              <label className="form-label">Tipo de Moneda</label>
              <select
                className="form-input"
                value={configWeb.moneda || 'Bs'}
                onChange={(e) => actualizarConfigWeb({ moneda: e.target.value }, true)}
              >
                <option value="Bs">Bs (Bolivianos)</option>
                <option value="$">$ (Dólares)</option>
                <option value="S/">S/ (Soles)</option>
                <option value="ARS">ARS (Pesos Argentinos)</option>
                <option value="CLP">CLP (Pesos Chilenos)</option>
                <option value="COP">COP (Pesos Colombianos)</option>
                <option value="MXN">MXN (Pesos Mexicanos)</option>
                <option value="€">€ (Euros)</option>
              </select>
            </div>

            <TelefonoInput
              label="Número de WhatsApp"
              value={configWeb.whatsapp || ''}
              onChange={whatsapp => actualizarConfigWeb({ whatsapp })}
            />
          </div>

          <div className="flex flex-wrap gap-6">
            <div className="form-group mb-0 flex-1">
              <label className="form-label">Color Primario</label>
              <div className="flex-row-gap">
                <input 
                  type="color" 
                  style={{ height: '40px', width: '40px', padding: '0', cursor: 'pointer', border: 'none' }}
                  value={configWeb.colorPrimario || '#0043ce'}
                  onChange={(e) => actualizarConfigWeb({ colorPrimario: e.target.value })}
                />
                <span className="text-muted text-sm font-mono">{configWeb.colorPrimario || '#0043ce'}</span>
              </div>
            </div>

            <div className="form-group mb-0 flex-1">
              <label className="form-label">Color Secundario</label>
              <div className="flex-row-gap">
                <input 
                  type="color" 
                  style={{ height: '40px', width: '40px', padding: '0', cursor: 'pointer', border: 'none' }}
                  value={configWeb.colorSecundario || '#ffffff'}
                  onChange={(e) => actualizarConfigWeb({ colorSecundario: e.target.value })}
                />
                <span className="text-muted text-sm font-mono">{configWeb.colorSecundario || '#ffffff'}</span>
              </div>
            </div>
          </div>

          {(storeData.plan?.nivel || 0) >= 2 && (
            <div className="form-group mb-0 border-t pt-4 mt-2">
              <label className="form-label">Banner Principal</label>
              {configWeb.banners && configWeb.banners.length > 0 && (
                <div className="mb-2">
                  <img src={configWeb.banners[0].url} alt="Banner Actual" className="w-full h-32 object-cover rounded-md border border-gray-200" />
                </div>
              )}
              <input 
                type="file" 
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="form-input"
                disabled={isUploadingBanner}
                onChange={e => {
                  const f = e.target.files?.[0] || null;
                  const error = f ? validarImagen(f) : null;
                  if (error) {
                    alert(error);
                    e.target.value = '';
                    return;
                  }
                  if (f) void subirBannerInmediato(f);
                }}
              />
              <p className="text-xs text-muted mt-1">
                {isUploadingBanner ? 'Subiendo banner...' : 'Recomendado: 1200x400px. Se actualiza al seleccionarlo.'}
              </p>
            </div>
          )}

          <p className="text-xs text-muted pt-2 border-t m-0">
            Todos los cambios se guardan automáticamente en el servidor.
          </p>
        </div>
      </div>
    </div>
  );
}
