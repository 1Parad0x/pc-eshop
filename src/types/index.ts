export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
  specs: string[];
  inStock: boolean;
  rating: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
}

export interface OrderLine {
  id: number;
  name: string;
  unitCents: number;
  quantity: number;
}

export interface Totals {
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
}

export interface Order extends Totals {
  version: 2;
  id: string;
  date: string;
  currency: "EUR";
  items: OrderLine[];
}

// The original checkout saved only the goods total in euros.
export interface LegacyOrder {
  version?: never;
  id: string;
  date: string;
  items: CartItem[];
  total: number;
}
