import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { Product } from '../utils/product'

export interface CartItem {
  id: string
  product: Product
  quantity: number
  tenantId: string
  addedAt: Date
}

interface CartState {
  items: CartItem[]
  isOpen: boolean

  // Actions
  addItem: (product: Product, tenantId: string, quantity?: number) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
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
  getItemQuantity: (productId: string) => number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (product: Product, tenantId: string, quantity = 1) => {
        console.log('🛒 Cart Store: Adding item to cart', {
          productId: product.id,
          productName: product.name,
          quantity,
          tenantId
        })

        set((state) => {
          const existingItem = state.items.find(
            (item) => item.product.id === product.id && item.tenantId === tenantId
          )

          if (existingItem) {
            console.log('🛒 Cart Store: Item already exists, updating quantity', {
              oldQuantity: existingItem.quantity,
              newQuantity: existingItem.quantity + quantity
            })
            // Update quantity if item already exists
            return {
              items: state.items.map((item) =>
                item.product.id === product.id && item.tenantId === tenantId
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              ),
            }
          } else {
            console.log('🛒 Cart Store: Adding new item to cart')
            // Add new item
            const newItem: CartItem = {
              id: `${product.id}-${tenantId}`,
              product,
              quantity,
              tenantId,
              addedAt: new Date(),
            }
            return {
              items: [...state.items, newItem],
            }
          }
        })

        const updatedState = get()
        console.log('🛒 Cart Store: Cart updated', {
          totalItems: updatedState.items.length,
          totalQuantity: updatedState.getTotalItems()
        })
      },

      removeItem: (productId: string) => {
        console.log('🛒 Cart Store: Removing item', { productId })
        set((state) => ({
          items: state.items.filter((item) => item.product.id !== productId),
        }))
        console.log('🛒 Cart Store: Item removed, total items:', get().items.length)
      },

      updateQuantity: (productId: string, quantity: number) => {
        console.log('🛒 Cart Store: Updating quantity', { productId, quantity })

        if (quantity <= 0) {
          console.log('🛒 Cart Store: Quantity is 0, removing item')
          get().removeItem(productId)
          return
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.product.id === productId
              ? { ...item, quantity }
              : item
          ),
        }))
        console.log('🛒 Cart Store: Quantity updated')
      },

      clearCart: () => {
        console.log('🛒 Cart Store: Clearing entire cart')
        set({ items: [] })
      },

      clearTenantCart: (tenantId: string) => {
        console.log('🛒 Cart Store: Clearing tenant cart', { tenantId })
        set((state) => ({
          items: state.items.filter((item) => item.tenantId !== tenantId),
        }))
      },

      toggleCart: () => {
        const currentState = get().isOpen
        console.log('🛒 Cart Store: Toggling cart', { wasOpen: currentState, willBeOpen: !currentState })
        set((state) => ({ isOpen: !state.isOpen }))
      },

      openCart: () => {
        console.log('🛒 Cart Store: Opening cart sidebar')
        set({ isOpen: true })
      },

      closeCart: () => {
        console.log('🛒 Cart Store: Closing cart sidebar')
        set({ isOpen: false })
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0)
      },

      getTotalPrice: () => {
        return get().items.reduce(
          (total, item) => total + (item.product.price * item.quantity),
          0
        )
      },

      getTenantItems: (tenantId: string) => {
        return get().items.filter((item) => item.tenantId === tenantId)
      },

      getTenantTotal: (tenantId: string) => {
        return get().getTenantItems(tenantId).reduce(
          (total, item) => total + (item.product.price * item.quantity),
          0
        )
      },

      getItemQuantity: (productId: string) => {
        const item = get().items.find((item) => item.product.id === productId)
        return item ? item.quantity : 0
      },
    }),
    {
      name: 'grocery-cart-storage',
      storage: createJSONStorage(() => localStorage),
      // Only persist cart items, not UI state
      partialize: (state) => ({ items: state.items }),
    }
  )
)