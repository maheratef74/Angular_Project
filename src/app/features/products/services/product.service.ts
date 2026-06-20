import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Product } from '../../../core/models/product.model';

export interface ProductFilters {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sortBy?: 'price_asc' | 'price_desc' | 'name_asc' | 'name_desc' | 'newest';
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/products`;

  /**
   * Fetch all products with optional filtering and sorting.
   * JSON Server supports: _sort, _order, q (full-text search), and field filters.
   */
  getProducts(filters?: ProductFilters): Observable<Product[]> {
    let params = new HttpParams();

    if (filters) {
      // Full-text search
      if (filters.search) {
        params = params.set('q', filters.search);
      }

      // Category filter
      if (filters.category) {
        params = params.set('category', filters.category);
      }

      // Sorting
      if (filters.sortBy) {
        switch (filters.sortBy) {
          case 'price_asc':
            params = params.set('_sort', 'price').set('_order', 'asc');
            break;
          case 'price_desc':
            params = params.set('_sort', 'price').set('_order', 'desc');
            break;
          case 'name_asc':
            params = params.set('_sort', 'name').set('_order', 'asc');
            break;
          case 'name_desc':
            params = params.set('_sort', 'name').set('_order', 'desc');
            break;
          case 'newest':
            params = params.set('_sort', 'createdAt').set('_order', 'desc');
            break;
        }
      }
    }

    return this.http.get<Product[]>(this.apiUrl, { params });
  }

  /**
   * Fetch a single product by its ID.
   */
  getProductById(id: string): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  /**
   * Fetch products by category (for related products).
   */
  getProductsByCategory(category: string): Observable<Product[]> {
    const params = new HttpParams().set('category', category);
    return this.http.get<Product[]>(this.apiUrl, { params });
  }

  /**
   * Extract unique categories from products.
   */
  getCategories(): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl);
  }
}
