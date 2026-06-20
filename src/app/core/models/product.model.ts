export interface Product {
  id?: number | string;
  name: string;
  description: string;
  price: number;
  category: string;
  categoryId: number | string;
  image: string;
  stock: number;
  status: 'active' | 'inactive';
  createdAt?: string;
}
