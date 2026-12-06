export interface CheckoutItem {
  productId: number;
  quantity: number;
  expectedPrice: string;
}

export interface TransactionSummary {
  id: number;
  date: string;
  total: number;
}

export interface TransactionDetail extends TransactionSummary {
  customer: { name: string };
  items: {
    product: { id: number; name: string; category: string };
    quantity: number;
    price: number;
    subtotal: number;
  }[];
}

export interface DashboardSummary {
  productCount: number;
  transactionCount: number;
  salesTotal: number;
  bestSellingProduct: string;
}
