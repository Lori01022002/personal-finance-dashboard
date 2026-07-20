export type Account = {
  id: string
  user_id: string
  name: string
  type: 'bank' | 'cash' | 'card' | 'investment'
  opening_balance: number
  created_at: string
}

export type Transaction = {
  id: string
  user_id: string
  account_id: string
  type: 'income' | 'expense'
  amount: number
  category: string
  description: string | null
  occurred_on: string
  created_at: string
}
