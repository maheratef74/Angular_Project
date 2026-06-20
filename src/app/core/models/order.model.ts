export interface OrderItem {
  productId: number | string;
  productName: string;
  quantity: number;
  price: number;
}

export interface Order {
  id?: number | string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'paid' | 'unpaid' | 'refunded';
  orderDate: string;
  notes?: string;
}
