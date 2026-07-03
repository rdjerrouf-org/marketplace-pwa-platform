import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { Product } from '../utils/product'

/**
 * The selected variant carried on a cart line (size/color, etc.).
 * Optional — grocery-style single-SKU products have no variant.
 */
export interface CartVariant {
  id: string
  name: string                      // e.g. "M / Black"
  price: number                     // whole DZD (overrides product price)
  options: Record<string, string>   // { size, color }
}

export interface CartItem {
  id: string                        // line id: product.id, or `${product.id}::${variant.id}`
  product: Product
  variant?: CartVariant
  quantity: number
  tenantId: string
  addedAt: Date
}

/** The line id uniquely identifies a product+variant combination in the cart. */
function lineId(productId: string, variant?: { id: string }): string {
  return variant ? `${productId}::${variant.id}` : productId
}

/** Effective unit price for a line — the variant price when present, else the product price. */
function unitPrice(item: CartItem): number {
  return item.variant?.price ?? item.product.price
}

interface CartState {
  items: CartItem[]
  isOpen: boolean

  // Actions — mutation methods operate on the LINE id (see lineId()), so the
  // same product in two variants are independent lines.
  addItem: (product: Product, tenantId: string, quantity?: number, variant?: CartVariant) => void
  removeItem: (lineId: string) => void
  updateQuantity: (lineId: string, quantity: number) => void
  clearCart: () => void
  clearTenantCart: (tenantId: string) => void
  toggleCart: () => void
  openCart: () => void
  closeCart: () => void

  // Computed values
  getTotalItems: () => number
  getTotalPrice: () => number
  getTenantItems: (tenantId: string) => CartItem[]
  getTenantTotal: (tenantId: string) => number
  getItemQuantity: (lineId: string) => number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (product: Product, tenantId: string, quantity = 1, variant?: CartVariant) => {
        const id = lineId(product.id, variant)
        console.log('🛒 Cart Store: Adding item to cart', {
          lineId: id, productName: product.name, variant: variant?.name, quantity, tenantId
        })

        set((state) => {
          const existingItem = state.items.find(
            (item) => item.id === id && item.tenantId === tenantId
          )

          if (existingItem) {
            // Same product+variant already present — bump the quantity
            return {
              items: state.items.map((item) =>
                item.id === id && item.tenantId === tenantId
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              ),
            }
          }

          // New line
          const newItem: CartItem = {
            id,
            product,
            variant,
            quantity,
            tenantId,
            addedAt: new Date(),
          }
          return { items: [...state.items, newItem] }
        })
      },

      removeItem: (id: string) => {
        console.log('🛒 Cart Store: Removing line', { lineId: id })
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        }))
      },

      updateQuantity: (id: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(id)
          return
        }
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, quantity } : item
          ),
        }))
      },

      clearCart: () => set({ items: [] }),

      clearTenantCart: (tenantId: string) => {
        set((state) => ({
          items: state.items.filter((item) => item.tenantId !== tenantId),
        }))
      },

      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0)
      },

      getTotalPrice: () => {
        return get().items.reduce((total, item) => total + unitPrice(item) * item.quantity, 0)
      },

      getTenantItems: (tenantId: string) => {
        return get().items.filter((item) => item.tenantId === tenantId)
      },

      getTenantTotal: (tenantId: string) => {
        return get().getTenantItems(tenantId).reduce(
          (total, item) => total + unitPrice(item) * item.quantity, 0
        )
      },

      getItemQuantity: (id: string) => {
        const item = get().items.find((item) => item.id === id)
        return item ? item.quantity : 0
      },
    }),
    {
      name: 'marketplace-cart-storage',
      storage: createJSONStorage(() => localStorage),
      // Only persist cart items, not UI state
      partialize: (state) => ({ items: state.items }),
    }
  )
)
