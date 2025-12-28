export enum ExpenseCategory {
  RENT = 'Rent',
  UTILITIES = 'Utilities',
  SUPPLIES = 'Supplies',
  EQUIPMENT = 'Equipment',
  MAINTENANCE = 'Maintenance',
  INSURANCE = 'Insurance',
  LICENSING = 'Licensing',
  MARKETING = 'Marketing',
  TRAVEL = 'Travel',
  MEALS = 'Meals',
  SOFTWARE = 'Software',
  SUBSCRIPTIONS = 'Subscriptions',
  TRAINING = 'Training',
  LEGAL = 'Legal',
  ACCOUNTING = 'Accounting',
  OTHER = 'Other'
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  vendor: string;
  date: string;
  paymentMethod: string;
  notes?: string;
  createdAt: string;
}

export interface ExpenseFilter {
  search?: string;
  category?: ExpenseCategory;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
  vendor?: string;
  paymentMethod?: string;
}

export interface ExpenseAnalytics {
  totalExpenses: number;
  categoryBreakdown: Record<string, number>;
  monthlyTrends: Record<string, number>;
  vendorAnalysis: Record<string, number>;
  paymentMethodAnalysis: Record<string, number>;
  topExpenses: Expense[];
  averageDailyExpense: number;
  expenseCount: number;
  averageExpense: number;
}

export interface RecurringExpense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  vendor: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  startDate: string;
  endDate?: string;
  lastProcessed?: string;
  paymentMethod: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
}

export interface ExpenseNotification {
  id: string;
  type: 'expense_limit' | 'recurring_due' | 'budget_alert' | 'vendor_payment' | 'system';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error';
  isRead: boolean;
  createdAt: string;
  relatedExpenseId?: string;
  actionUrl?: string;
}

export interface ExpenseChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string[];
    borderColor?: string;
    borderWidth?: number;
  }[];
}

export interface ExpenseReport {
  period: string;
  totalExpenses: number;
  categoryBreakdown: Record<string, number>;
  topVendors: Array<{ vendor: string; amount: number }>;
  averageDailyExpense: number;
  expenseCount: number;
  generatedAt: string;
} 