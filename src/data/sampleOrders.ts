export interface SampleOrder {
  id: number
  date: string
  status: 'Delivered' | 'In Transit'
  total: number
  items: { name: string; quantity: number }[]
}

export const sampleOrders: SampleOrder[] = [
  {
    id: 1,
    date: '2024-02-15',
    status: 'Delivered',
    total: 299.99,
    items: [{ name: 'Premium Wireless Headphones', quantity: 1 }],
  },
  {
    id: 2,
    date: '2024-02-10',
    status: 'In Transit',
    total: 399.98,
    items: [{ name: 'Modern Minimalist Watch', quantity: 2 }],
  },
]
