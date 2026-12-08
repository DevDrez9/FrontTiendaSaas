import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartSelectedOption {
  grupo: string;
  opcion: string;
  precioExtra: number;
}

export interface CartItem {
  cartKey?: string;
  id: number;
  nombre: string;
  precio: number;
  imagenUrl?: string;
  cantidad: number;
  opcionesSeleccionadas?: CartSelectedOption[];
  notas?: string;
}

function buildCartKey(item: Omit<CartItem, 'cantidad' | 'cartKey'>): string {
  const opts = (item.opcionesSeleccionadas || [])
    .map((o) => `${o.grupo}:${o.opcion}`)
    .sort()
    .join('|');
  const notas = (item.notas || '').trim();
  return `${item.id}__${opts}__${notas}`;
}

interface CartState {
  tiendaId: number | null;
  items: CartItem[];
  addToCart: (tiendaId: number, item: Omit<CartItem, 'cantidad' | 'cartKey'>, cantidadAAgregar?: number) => void;
  removeFromCart: (itemKeyOrId: string | number) => void;
  updateQuantity: (itemKeyOrId: string | number, cantidad: number) => void;
  clearCart: () => void;
  getTotal: () => number;
}

const matchesItem = (item: CartItem, keyOrId: string | number) =>
  typeof keyOrId === 'string' ? (item.cartKey || String(item.id)) === keyOrId : item.id === keyOrId;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      tiendaId: null,
      items: [],
      addToCart: (tiendaId, newItem, cantidadAAgregar = 1) => {
        const cartKey = buildCartKey(newItem);
        set((state) => {
          // Si el usuario intenta comprar en una tienda diferente, limpiamos el carrito
          if (state.tiendaId !== null && state.tiendaId !== tiendaId) {
            return { tiendaId, items: [{ ...newItem, cartKey, cantidad: cantidadAAgregar }] };
          }

          const existingItem = state.items.find((item) => (item.cartKey || String(item.id)) === cartKey);
          if (existingItem) {
            return {
              tiendaId,
              items: state.items.map((item) =>
                (item.cartKey || String(item.id)) === cartKey
                  ? { ...item, cantidad: item.cantidad + cantidadAAgregar }
                  : item
              ),
            };
          }
          return { tiendaId, items: [...state.items, { ...newItem, cartKey, cantidad: cantidadAAgregar }] };
        });
      },
      removeFromCart: (itemKeyOrId) => {
        set((state) => ({
          items: state.items.filter((item) => !matchesItem(item, itemKeyOrId)),
        }));
      },
      updateQuantity: (itemKeyOrId, cantidad) => {
        if (cantidad <= 0) return get().removeFromCart(itemKeyOrId);
        set((state) => ({
          items: state.items.map((item) =>
            matchesItem(item, itemKeyOrId) ? { ...item, cantidad } : item
          ),
        }));
      },
      clearCart: () => {
        set({ items: [], tiendaId: null });
      },
      getTotal: () => {
        return get().items.reduce((total, item) => total + item.precio * item.cantidad, 0);
      },
    }),
    {
      name: 'saas-cart-storage',
    }
  )
);
