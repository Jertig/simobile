export interface ProductInput {
  name: string;
  category: string;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  imageUrl: string;
}

export interface Product extends ProductInput {
  id: number;
  version: number;
  imageFile: string | null;
}

export interface ProductListState {
  products: Product[];
  loading: boolean;
  offline: boolean;
  hasCache: boolean;
}
