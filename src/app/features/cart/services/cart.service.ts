import { Injectable, signal, computed, effect } from '@angular/core';
import { Product } from '../../../core/models/product.model';
import { CartItem } from '../../../core/models/cart.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly STORAGE_KEY = 'shopping_cart';

  /** Signal holding the cart items array */
  cartItems = signal<CartItem[]>(this.loadCartFromStorage());

  /** Computed signal for total number of items */
  totalItems = computed(() =>
    this.cartItems().reduce((sum, item) => sum + item.quantity, 0)
  );

  /** Computed signal for the total price */
  totalPrice = computed(() =>
    this.cartItems().reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  );

  constructor() {
    // Persist cart to localStorage whenever it changes
    effect(() => {
      const items = this.cartItems();
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    });
  }

  /**
   * Add a product to the cart. If it already exists, increment the quantity.
   */
  addToCart(product: Product, quantity: number = 1): void {
    const currentItems = this.cartItems();
    const existingIndex = currentItems.findIndex(item => item.product.id === product.id);

    if (existingIndex > -1) {
      const updatedItems = [...currentItems];
      const newQty = updatedItems[existingIndex].quantity + quantity;
      // Don't exceed stock
      updatedItems[existingIndex] = {
        ...updatedItems[existingIndex],
        quantity: Math.min(newQty, product.stock)
      };
      this.cartItems.set(updatedItems);
    } else {
      this.cartItems.set([...currentItems, { product, quantity: Math.min(quantity, product.stock) }]);
    }
  }

  /**
   * Update the quantity of a specific cart item.
   */
  updateQuantity(productId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    const updatedItems = this.cartItems().map(item =>
      item.product.id === productId
        ? { ...item, quantity: Math.min(quantity, item.product.stock) }
        : item
    );
    this.cartItems.set(updatedItems);
  }

  /**
   * Remove a product from the cart.
   */
  removeFromCart(productId: string): void {
    this.cartItems.set(this.cartItems().filter(item => item.product.id !== productId));
  }

  /**
   * Clear the entire cart.
   */
  clearCart(): void {
    this.cartItems.set([]);
  }

  /**
   * Check if a product is already in the cart.
   */
  isInCart(productId: string): boolean {
    return this.cartItems().some(item => item.product.id === productId);
  }

  /**
   * Get quantity of a specific product in cart.
   */
  getItemQuantity(productId: string): number {
    const item = this.cartItems().find(item => item.product.id === productId);
    return item ? item.quantity : 0;
  }

  private loadCartFromStorage(): CartItem[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }
}
