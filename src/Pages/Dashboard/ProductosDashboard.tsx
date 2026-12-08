import { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { Plus, Trash2 } from 'lucide-react';
import './Dashboard.css';
import { fixImageUrl } from '../../config/api';

// Mismos formatos y tamaño que acepta el backend en /upload/image
const FORMATOS_IMAGEN = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_IMAGEN_MB = 5;
const validarImagen = (f: File): string | null => {
  if (!FORMATOS_IMAGEN.includes(f.type)) return `"${f.name}" no es un formato permitido (usa JPG, PNG, WEBP, GIF o AVIF).`;
  if (f.size > MAX_IMAGEN_MB * 1024 * 1024) return `"${f.name}" pesa más de ${MAX_IMAGEN_MB} MB.`;
  return null;
};


export default function ProductosDashboard() {
  const { token } = useAuthStore();
  const [storeData, setStoreData] = useState<any>(null);
  const [productos, setProductos] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limitPerPage = 10;
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentEditId, setCurrentEditId] = useState<number | null>(null);
  const [formProd, setFormProd] = useState({
    nombre: '',
    precio: '',
    categoriaId: '',
    descripcion: '',
    disponible: true,
    orden: 0,
    etiquetas: [] as string[],
    opciones: [] as { nombre: string; obligatorio: boolean; multiple: boolean; opciones: { nombre: string; precioExtra: number }[] }[],
  });
  const [imagenFiles, setImagenFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [imagesModified, setImagesModified] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const fetchProductsPage = async (pageNumber: number, storeId?: number) => {
    const targetStoreId = storeId || storeData?.id;
    if (!targetStoreId) return;
    try {
      const resProd = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/producto/tienda/${targetStoreId}?page=${pageNumber}&limit=${limitPerPage}`);
      setProductos(resProd.data.data || []);
      setTotalPages(resProd.data.meta?.pages || 1);
      setPage(pageNumber);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchData = async () => {
    try {
      const resStores = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/tiendas`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const miTienda = resStores.data[0];
      setStoreData(miTienda);

      if (miTienda) {
        await fetchProductsPage(1, miTienda.id);
        
        if ((miTienda.plan?.nivel || 0) >= 2) {
          const resCat = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/categoria/tienda/${miTienda.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setCategorias(resCat.data || []);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    try {
      const isAdvanced = (storeData.plan?.nivel || 0) >= 2;
      let finalCategoriaId = isAdvanced ? formProd.categoriaId : null;

      if (isAdvanced && !finalCategoriaId) {
        alert('Debes seleccionar una categoría');
        setIsUploading(false);
        return;
      }

      let uploadedUrls = [];
      if (imagenFiles.length > 0) {
        for (const file of imagenFiles) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('productoNombre', formProd.nombre);
          formData.append('tiendaId', storeData.id.toString());

          const uploadRes = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/upload/image`, formData, {
            headers: { 
              Authorization: `Bearer ${token}`
            }
          });
          uploadedUrls.push(uploadRes.data.url);
        }
      }

      const payload: any = {
        nombre: formProd.nombre,
        descripcion: formProd.descripcion,
        precio: parseFloat(formProd.precio),
        tiendaId: storeData.id,
        disponible: formProd.disponible,
        orden: Number(formProd.orden) || 0,
        etiquetas: formProd.etiquetas,
        opciones: formProd.opciones,
      };
      if (storeData?.tipo === 'MENU_DIGITAL') {
        payload.controlarStock = false;
      }

      let allImageUrls: string[] = [];
      if (isEditMode) {
        allImageUrls = [...existingImages.map(img => img.url), ...uploadedUrls];
      } else {
        allImageUrls = [...uploadedUrls];
      }

      if (!isEditMode) {
        payload.stock = 10; 
      }

      if (imagesModified || !isEditMode) {
        if (allImageUrls.length > 0) {
          payload.imagenUrl = allImageUrls[0];
          payload.imagenes = allImageUrls.map((url, idx) => ({ url, orden: idx }));
        } else {
          payload.imagenUrl = null;
          payload.imagenes = [];
        }
      }

      if (finalCategoriaId) payload.categoriaId = Number(finalCategoriaId);

      if (isEditMode && currentEditId) {
        await axios.patch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/producto/${currentEditId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        await fetchProductsPage(page); // Reload current page
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/producto`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        await fetchProductsPage(1); // Go to first page to see the new product
      }
      
      handleCloseModal();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error al guardar el producto');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setIsEditMode(false);
    setCurrentEditId(null);
    setFormProd({
      nombre: '',
      precio: '',
      categoriaId: '',
      descripcion: '',
      disponible: true,
      orden: 0,
      etiquetas: [],
      opciones: [],
    });
    setImagenFiles([]);
    setExistingImages([]);
    setImagesModified(false);
  };

  const handleOpenEdit = (p: any) => {
    setIsEditMode(true);
    setCurrentEditId(p.id);
    setFormProd({ 
      nombre: p.nombre, 
      precio: p.precio.toString(), 
      categoriaId: p.categoriaId ? p.categoriaId.toString() : '',
      descripcion: p.descripcion || '',
      disponible: p.disponible ?? true,
      orden: p.orden ?? 0,
      etiquetas: Array.isArray(p.etiquetas) ? p.etiquetas : [],
      opciones: Array.isArray(p.opciones) ? p.opciones : [],
    });
    setImagenFiles([]);
    setExistingImages(p.imagenes?.length > 0 ? p.imagenes : (p.imagenUrl ? [{url: p.imagenUrl}] : []));
    setImagesModified(false);
    setIsModalOpen(true);
  };

  const handleOpenCreate = () => {
    setIsEditMode(false);
    setCurrentEditId(null);
    setFormProd({
      nombre: '',
      precio: '',
      categoriaId: '',
      descripcion: '',
      disponible: true,
      orden: 0,
      etiquetas: [],
      opciones: [],
    });
    setImagenFiles([]);
    setIsModalOpen(true);
  };

  const handleToggleDisponible = async (p: any) => {
    try {
      const nuevoEstado = !(p.disponible ?? true);
      await axios.patch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/producto/${p.id}`, {
        disponible: nuevoEstado,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProductos((prev) => prev.map((item) => item.id === p.id ? { ...item, disponible: nuevoEstado } : item));
    } catch (err) {
      alert('Error al actualizar disponibilidad');
    }
  };

  const handleDelete = async (id: number) => {
    if(!confirm('¿Seguro que deseas eliminar este producto?')) return;
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/producto/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchProductsPage(page);
    } catch(err) {
      alert('Error al eliminar');
    }
  };

  if (loading) return <div className="p-8 text-muted">Cargando catálogo...</div>;

  if (!storeData) {
    return (
      <div className="p-8">
        <div className="warning-card">
          <h3>Aún no tienes una tienda</h3>
          <p>Por favor contacta al administrador para configurar tu cuenta.</p>
        </div>
      </div>
    );
  }

  if (!storeData.planId) {
    return (
      <div className="p-8">
        <div className="warning-card">
          <h3>Suscripción Pendiente 🔒</h3>
          <p>Tu tienda está creada pero no tienes una suscripción activa.</p>
          <p>No podrás subir productos ni imágenes hasta que el administrador asigne un plan a tu tienda.</p>
        </div>
      </div>
    );
  }

  const esMenu = storeData?.tipo === 'MENU_DIGITAL';

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold">{esMenu ? 'Menú Digital (Platillos)' : 'Catálogo de Productos'}</h1>
          <p className="text-muted">Gestiona los {esMenu ? 'platillos' : 'productos'} de {storeData.nombre}</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={20} /> {esMenu ? 'Nuevo Platillo' : 'Nuevo Producto'}
        </button>
      </div>

      {productos.length === 0 ? (
        <div className="empty-state">
          {page > 1 ? 'No hay registros en esta página.' : `Aún no tienes ${esMenu ? 'platillos' : 'productos'}. ¡Agrega el primero!`}
        </div>
      ) : (
        <div className="dashboard-products-grid">
          {productos.map(p => (
            <div key={p.id} className="card p-4" style={{ opacity: p.disponible === false ? 0.7 : 1 }}>
              {p.imagenUrl && <img src={p.imagenUrl} alt={p.nombre} className="prod-img" />}
              <div className="flex justify-between items-start gap-2 mb-2">
                <h4 className="font-semibold m-0">{p.nombre}</h4>
                <button
                  type="button"
                  onClick={() => handleToggleDisponible(p)}
                  className={`badge ${p.disponible === false ? 'badge-danger' : 'badge-success'}`}
                  style={{ cursor: 'pointer', border: 'none', fontSize: '0.72rem' }}
                  title="Cambiar disponibilidad"
                >
                  {p.disponible === false ? 'Agotado' : 'Disponible'}
                </button>
              </div>
              <div className="prod-price">Bs {p.precio}</div>
              <div className="flex gap-2 mt-4">
                <button className="btn btn-secondary flex-1 justify-center" onClick={() => handleOpenEdit(p)}>
                  Editar
                </button>
                <button className="btn btn-danger flex-1 justify-center" onClick={() => handleDelete(p.id)}>
                  <Trash2 size={16} /> Borrar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-8">
          <button 
            className="btn btn-secondary" 
            disabled={page === 1}
            onClick={() => fetchProductsPage(page - 1)}
          >
            Anterior
          </button>
          <span className="py-2 px-4 bg-white rounded shadow-sm border font-medium text-sm">
            Página {page} de {totalPages}
          </span>
          <button 
            className="btn btn-secondary" 
            disabled={page >= totalPages}
            onClick={() => fetchProductsPage(page + 1)}
          >
            Siguiente
          </button>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up">
            <div className="modal-header">
              <h3>
                {isEditMode
                  ? (esMenu ? 'Editar Platillo' : 'Editar Producto')
                  : (esMenu ? 'Crear Nuevo Platillo' : 'Crear Nuevo Producto')}
              </h3>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSaveProduct}>
                <div className="form-group">
                  <label className="form-label">{esMenu ? 'Nombre del Platillo' : 'Nombre del Producto'}</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    required 
                    value={formProd.nombre}
                    onChange={e => setFormProd({...formProd, nombre: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Precio</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    required 
                    min="0" step="0.01"
                    value={formProd.precio}
                    onChange={e => setFormProd({...formProd, precio: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción</label>
                  <textarea 
                    className="form-input" 
                    value={formProd.descripcion}
                    onChange={e => setFormProd({...formProd, descripcion: e.target.value})}
                  />
                </div>
                <div className="flex gap-4">
                  <div className="form-group flex-1">
                    <label className="form-label">Orden</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formProd.orden}
                      onChange={e => setFormProd({ ...formProd, orden: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group flex-1 flex items-center" style={{ paddingTop: '1.5rem' }}>
                    <label className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={formProd.disponible}
                        onChange={e => setFormProd({ ...formProd, disponible: e.target.checked })}
                      />
                      Disponible para pedir
                    </label>
                  </div>
                </div>

                {esMenu && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Etiquetas dietéticas</label>
                      <div className="flex flex-wrap" style={{ gap: '0.75rem' }}>
                        {[
                          { id: 'vegetariano', label: '🥗 Vegetariano' },
                          { id: 'vegano', label: '🌱 Vegano' },
                          { id: 'picante', label: '🌶️ Picante' },
                          { id: 'sin_gluten', label: '🌾 Sin Gluten' },
                        ].map((tag) => {
                          const active = formProd.etiquetas.includes(tag.id);
                          return (
                            <label key={tag.id} className="flex items-center gap-1 text-sm" style={{ cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={active}
                                onChange={() => {
                                  const next = active
                                    ? formProd.etiquetas.filter((t) => t !== tag.id)
                                    : [...formProd.etiquetas, tag.id];
                                  setFormProd({ ...formProd, etiquetas: next });
                                }}
                              />
                              {tag.label}
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="form-group">
                      <div className="flex justify-between items-center mb-2">
                        <label className="form-label m-0">Modificadores / Extras (opcional)</label>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
                          onClick={() =>
                            setFormProd({
                              ...formProd,
                              opciones: [
                                ...formProd.opciones,
                                { nombre: 'Extras', obligatorio: false, multiple: true, opciones: [{ nombre: '', precioExtra: 0 }] },
                              ],
                            })
                          }
                        >
                          + Agregar grupo
                        </button>
                      </div>
                      {formProd.opciones.map((g, gIdx) => (
                        <div key={gIdx} className="mb-3 p-3" style={{ border: '1px solid #e5e7eb', borderRadius: '0.5rem' }}>
                          <div className="flex gap-2 mb-2 items-center">
                            <input
                              type="text"
                              className="form-input flex-1"
                              placeholder="Ej. Tamaño o Extras"
                              value={g.nombre}
                              onChange={(e) => {
                                const copy = [...formProd.opciones];
                                copy[gIdx].nombre = e.target.value;
                                setFormProd({ ...formProd, opciones: copy });
                              }}
                            />
                            <label className="text-xs flex items-center gap-1">
                              <input
                                type="checkbox"
                                checked={g.obligatorio}
                                onChange={(e) => {
                                  const copy = [...formProd.opciones];
                                  copy[gIdx].obligatorio = e.target.checked;
                                  setFormProd({ ...formProd, opciones: copy });
                                }}
                              />
                              Oblig.
                            </label>
                            <label className="text-xs flex items-center gap-1">
                              <input
                                type="checkbox"
                                checked={g.multiple}
                                onChange={(e) => {
                                  const copy = [...formProd.opciones];
                                  copy[gIdx].multiple = e.target.checked;
                                  setFormProd({ ...formProd, opciones: copy });
                                }}
                              />
                              Múltiple
                            </label>
                            <button
                              type="button"
                              className="btn btn-danger"
                              style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                              onClick={() => {
                                const copy = [...formProd.opciones];
                                copy.splice(gIdx, 1);
                                setFormProd({ ...formProd, opciones: copy });
                              }}
                            >
                              ✕
                            </button>
                          </div>
                          {g.opciones.map((op, oIdx) => (
                            <div key={oIdx} className="flex gap-2 mb-1 items-center">
                              <input
                                type="text"
                                className="form-input flex-1"
                                placeholder="Opción (ej. Queso extra)"
                                value={op.nombre}
                                onChange={(e) => {
                                  const copy = [...formProd.opciones];
                                  copy[gIdx].opciones[oIdx].nombre = e.target.value;
                                  setFormProd({ ...formProd, opciones: copy });
                                }}
                              />
                              <input
                                type="number"
                                className="form-input"
                                style={{ width: '90px' }}
                                placeholder="+Precio"
                                step="0.01"
                                value={op.precioExtra}
                                onChange={(e) => {
                                  const copy = [...formProd.opciones];
                                  copy[gIdx].opciones[oIdx].precioExtra = Number(e.target.value);
                                  setFormProd({ ...formProd, opciones: copy });
                                }}
                              />
                            </div>
                          ))}
                          <button
                            type="button"
                            className="text-xs text-primary mt-1"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                            onClick={() => {
                              const copy = [...formProd.opciones];
                              copy[gIdx].opciones.push({ nombre: '', precioExtra: 0 });
                              setFormProd({ ...formProd, opciones: copy });
                            }}
                          >
                            + Añadir opción
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label className="form-label">
                    Imágenes del Producto 
                    <span className="text-muted" style={{fontSize: '0.8rem', marginLeft: '0.5rem'}}>
                      (Max. {storeData.plan?.limiteImagenesPorProducto || 1})
                    </span>
                  </label>
                  
                  {isEditMode && existingImages.length > 0 && (
                    <div className="mb-4">
                      <div className="text-sm text-muted mb-2">Imágenes actuales (haz clic en la 'x' para eliminar):</div>
                      <div className="flex gap-2 flex-wrap">
                        {existingImages.map((img, idx) => (
                          <div key={idx} className="relative w-20 h-20 border rounded overflow-hidden">
                            <img src={fixImageUrl(img.url)} alt="img" className="w-full h-full object-cover" />
                            <button 
                              type="button"
                              style={{
                                position: 'absolute',
                                top: '4px',
                                right: '4px',
                                background: '#ef4444',
                                color: 'white',
                                border: '2px solid white',
                                borderRadius: '50%',
                                width: '26px',
                                height: '26px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                boxShadow: '0 2px 5px rgba(0,0,0,0.3)',
                                zIndex: 10
                              }}
                              onClick={() => {
                                const newArr = [...existingImages];
                                newArr.splice(idx, 1);
                                setExistingImages(newArr);
                                setImagesModified(true);
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <input 
                    type="file" 
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    multiple={(storeData.plan?.limiteImagenesPorProducto || 1) > 1}
                    className="form-input"
                    onChange={e => {
                      const todos = Array.from(e.target.files || []);
                      const errores = todos.map(validarImagen).filter(Boolean);
                      if (errores.length) alert(errores.join('\n'));
                      const files = todos.filter(f => !validarImagen(f));
                      if (!files.length) { e.target.value = ''; return; }
                      const limit = storeData.plan?.limiteImagenesPorProducto || 1;
                      if (limit === 1) {
                        setExistingImages([]);
                        setImagenFiles(files.slice(0, 1));
                      } else {
                        if (existingImages.length + files.length > limit) {
                          alert(`Tu plan permite máximo ${limit} imagen(es) en total.`);
                          setImagenFiles(files.slice(0, limit - existingImages.length));
                        } else {
                          setImagenFiles(files);
                        }
                      }
                      setImagesModified(true);
                    }}
                  />
                  {imagenFiles.length > 0 && (
                    <div className="text-sm mt-1 text-muted">
                      {imagenFiles.length} nueva(s) imagen(es) seleccionada(s)
                    </div>
                  )}
                </div>
                
                {(storeData?.plan?.nivel || 0) >= 2 && (
                  <div className="form-group border-t mt-4 pt-4">
                    <label className="form-label">Categoría</label>
                    <select 
                      className="form-input"
                      value={formProd.categoriaId}
                      onChange={e => setFormProd({...formProd, categoriaId: e.target.value})}
                      required
                    >
                      <option value="">Selecciona una categoría...</option>
                      {categorias.map(c => (
                        <option key={c.id} value={c.id}>{c.nombre}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>Cancelar</button>
                  <button type="submit" disabled={isUploading} className="btn btn-primary">
                    {isUploading ? 'Guardando...' : (isEditMode ? 'Actualizar Producto' : 'Guardar Producto')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
