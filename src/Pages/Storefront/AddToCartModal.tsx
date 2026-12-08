import { useState, useEffect } from 'react';
import { X, ShoppingCart } from 'lucide-react';
import { useCartStore, type CartSelectedOption } from '../../store/cartStore';
import { fixImageUrl } from '../../config/api';

interface GrupoOpcion {
  nombre: string;
  obligatorio?: boolean;
  multiple?: boolean;
  opciones: { nombre: string; precioExtra?: number }[];
}

export default function AddToCartModal({
  isOpen,
  onClose,
  producto,
  tiendaId,
  moneda = 'Bs',
}: {
  isOpen: boolean;
  onClose: () => void;
  producto: any;
  tiendaId: number;
  moneda?: string;
}) {
  const [cantidad, setCantidad] = useState(1);
  const [seleccionadas, setSeleccionadas] = useState<CartSelectedOption[]>([]);
  const [notas, setNotas] = useState('');
  const { addToCart } = useCartStore();

  const grupos: GrupoOpcion[] = Array.isArray(producto?.opciones) ? producto.opciones : [];

  useEffect(() => {
    if (isOpen && producto) {
      setCantidad(1);
      setNotas('');
      // Preseleccionar la primera opción de grupos obligatorios de selección única
      const iniciales: CartSelectedOption[] = [];
      for (const g of grupos) {
        if (g.obligatorio && !g.multiple && g.opciones?.length > 0) {
          iniciales.push({
            grupo: g.nombre,
            opcion: g.opciones[0].nombre,
            precioExtra: Number(g.opciones[0].precioExtra || 0),
          });
        }
      }
      setSeleccionadas(iniciales);
    }
  }, [isOpen, producto]);

  if (!isOpen || !producto) return null;

  const precioBase = Number(
    producto.enOferta && producto.precioOferta ? producto.precioOferta : producto.precio
  );
  const extraTotal = seleccionadas.reduce((sum, s) => sum + Number(s.precioExtra || 0), 0);
  const precioUnitario = precioBase + extraTotal;

  const toggleOpcion = (grupo: GrupoOpcion, op: { nombre: string; precioExtra?: number }) => {
    const precioExtra = Number(op.precioExtra || 0);
    if (grupo.multiple) {
      const existe = seleccionadas.some((s) => s.grupo === grupo.nombre && s.opcion === op.nombre);
      if (existe) {
        setSeleccionadas((prev) => prev.filter((s) => !(s.grupo === grupo.nombre && s.opcion === op.nombre)));
      } else {
        setSeleccionadas((prev) => [...prev, { grupo: grupo.nombre, opcion: op.nombre, precioExtra }]);
      }
    } else {
      setSeleccionadas((prev) => [
        ...prev.filter((s) => s.grupo !== grupo.nombre),
        { grupo: grupo.nombre, opcion: op.nombre, precioExtra },
      ]);
    }
  };

  const faltanObligatorios = grupos.some(
    (g) => g.obligatorio && !seleccionadas.some((s) => s.grupo === g.nombre)
  );

  const handleAdd = () => {
    if (faltanObligatorios) {
      alert('Por favor selecciona las opciones obligatorias.');
      return;
    }
    addToCart(
      tiendaId,
      {
        id: producto.id,
        nombre: producto.nombre,
        precio: precioUnitario,
        imagenUrl: producto.imagenUrl,
        opcionesSeleccionadas: seleccionadas.length > 0 ? seleccionadas : undefined,
        notas: notas.trim() || undefined,
      },
      cantidad
    );
    onClose();
  };

  return (
    <div className="add-modal-overlay" onClick={onClose}>
      <div className="add-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="add-modal-close" onClick={onClose}>
          <X size={18} />
        </button>

        <div className="add-modal-image-container">
          {producto.imagenUrl ? (
            <img src={fixImageUrl(producto.imagenUrl)} alt={producto.nombre} />
          ) : (
            <div style={{ color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <ShoppingCart size={40} style={{ opacity: 0.2, marginBottom: '0.5rem' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>Sin imagen</span>
            </div>
          )}
          <div className="add-modal-image-gradient"></div>
        </div>

        <div className="add-modal-body" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
          <h3 className="add-modal-title">{producto.nombre}</h3>
          {producto.descripcion && (
            <p className="text-sm text-muted mb-3">{producto.descripcion}</p>
          )}

          <div className="add-modal-price-row">
            <p className="add-modal-price" style={{ color: 'var(--primary-color, #3b82f6)' }}>
              {moneda}{precioUnitario.toFixed(2)}
            </p>
            {producto.enOferta && producto.precioOferta > 0 && (
              <p className="add-modal-price-old">{moneda}{producto.precio}</p>
            )}
          </div>

          {grupos.length > 0 && (
            <div className="flex flex-col gap-3 mb-4" style={{ textAlign: 'left' }}>
              {grupos.map((g) => (
                <div key={g.nombre} style={{ border: '1px solid #e5e7eb', borderRadius: '0.5rem', padding: '0.75rem' }}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-sm">{g.nombre}</span>
                    <span className="text-xs text-muted">
                      {g.obligatorio ? 'Obligatorio' : 'Opcional'} · {g.multiple ? 'Varios' : 'Elige 1'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {g.opciones.map((op) => {
                      const checked = seleccionadas.some(
                        (s) => s.grupo === g.nombre && s.opcion === op.nombre
                      );
                      return (
                        <label
                          key={op.nombre}
                          className="flex justify-between items-center text-sm py-1"
                          style={{ cursor: 'pointer' }}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type={g.multiple ? 'checkbox' : 'radio'}
                              name={`grupo-${g.nombre}`}
                              checked={checked}
                              onChange={() => toggleOpcion(g, op)}
                            />
                            {op.nombre}
                          </span>
                          {Number(op.precioExtra || 0) > 0 && (
                            <span className="text-xs font-medium text-muted">
                              +{moneda}{Number(op.precioExtra).toFixed(2)}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mb-4" style={{ textAlign: 'left' }}>
            <label className="text-xs font-medium text-muted block mb-1">
              Notas especiales (opcional)
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="Ej. Sin cebolla, poco picante..."
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
          </div>

          <div className="add-modal-qty-container">
            <label className="add-modal-qty-label">Selecciona la cantidad</label>
            <div className="qty-control">
              <button
                onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                disabled={cantidad <= 1}
              >-</button>
              <span>{cantidad}</span>
              <button onClick={() => setCantidad(cantidad + 1)}>+</button>
            </div>
          </div>

          <button
            className="add-modal-submit"
            style={{ backgroundColor: 'var(--primary-color, #3b82f6)' }}
            onClick={handleAdd}
            disabled={faltanObligatorios}
          >
            <ShoppingCart size={20} /> Añadir al Carrito • {moneda}{(precioUnitario * cantidad).toFixed(2)}
          </button>
        </div>
      </div>
    </div>
  );
}
