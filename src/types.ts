export interface Product {
  id: number;
  name: string;
  barcode: string;
  quantity: number;
  price: number;
  category: string;
  minStock?: number;
}
