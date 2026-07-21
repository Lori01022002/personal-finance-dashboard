export type AccountType = 'bank' | 'cash' | 'debit_card' | 'credit_card' | 'savings' | 'investment'

export type Account = {
  id: string
  user_id: string
  name: string
  type: AccountType
  currency: string
  opening_balance: number
  is_archived: boolean
  created_at: string
  updated_at: string
}

export type TransactionKind = 'income' | 'expense'

export type Category = {
  id: string
  user_id: string
  name: string
  kind: TransactionKind
  icon: string | null
  color: string | null
  is_system: boolean
  created_at: string
}

export type Transaction = {
  id: string
  user_id: string
  account_id: string
  category_id: string | null
  kind: TransactionKind
  currency?: string
  amount: number
  description: string | null
  transaction_date: string
  created_at: string
  updated_at: string
  recurring_transaction_id?: string | null
}
