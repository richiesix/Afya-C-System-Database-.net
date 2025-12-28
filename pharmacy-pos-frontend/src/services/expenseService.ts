import axios, { AxiosResponse } from 'axios';
import { Expense, ExpenseCategory, ExpenseAnalytics, ExpenseFilter, RecurringExpense, ExpenseNotification } from '../types/expense';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Enhanced Expense Service with API integration
export class ExpenseService {
  private recurringExpenses: RecurringExpense[] = [];
  private notifications: ExpenseNotification[] = [];

  constructor() {
    this.loadRecurringExpenses();
    this.loadNotifications();
  }

  // Core Expense Management
  async getExpenses(filters?: ExpenseFilter): Promise<Expense[]> {
    try {
      let url = '/api/expenses';
      const queryParams = new URLSearchParams();

      if (filters) {
        if (filters.category) queryParams.append('category', filters.category);
        if (filters.dateFrom) queryParams.append('dateFrom', filters.dateFrom);
        if (filters.dateTo) queryParams.append('dateTo', filters.dateTo);
        if (filters.minAmount) queryParams.append('minAmount', filters.minAmount.toString());
        if (filters.maxAmount) queryParams.append('maxAmount', filters.maxAmount.toString());
        if (filters.search) queryParams.append('search', filters.search);
      }

      if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
      }

      const response: AxiosResponse<{ success: boolean; data: Expense[] }> = await apiClient.get(url);
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching expenses:', error);
      throw new Error('Failed to fetch expenses');
    }
  }

  async addExpense(expense: Omit<Expense, 'id' | 'createdAt'>): Promise<Expense> {
    try {
      const response = await apiClient.post('/api/expenses', expense);
      return response.data;
    } catch (error) {
      console.error('Error creating expense:', error);
      throw new Error('Failed to create expense');
    }
  }

  async updateExpense(id: string, updates: Partial<Expense>): Promise<Expense> {
    try {
      const response = await apiClient.put(`/api/expenses/${id}`, updates);
      return response.data;
    } catch (error) {
      console.error(`Error updating expense ${id}:`, error);
      throw new Error(`Failed to update expense ${id}`);
    }
  }

  async deleteExpense(id: string): Promise<void> {
    try {
      await apiClient.delete(`/api/expenses/${id}`);
    } catch (error) {
      console.error(`Error deleting expense ${id}:`, error);
      throw new Error(`Failed to delete expense ${id}`);
    }
  }

  // Recurring Expenses Management
  async getRecurringExpenses(): Promise<RecurringExpense[]> {
    return this.recurringExpenses;
  }

  async addRecurringExpense(recurringExpense: Omit<RecurringExpense, 'id' | 'createdAt'>): Promise<RecurringExpense> {
    const newRecurringExpense: RecurringExpense = {
      ...recurringExpense,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };
    this.recurringExpenses.push(newRecurringExpense);
    this.saveRecurringExpenses();
    return newRecurringExpense;
  }

  async updateRecurringExpense(id: string, updates: Partial<RecurringExpense>): Promise<RecurringExpense> {
    const index = this.recurringExpenses.findIndex(expense => expense.id === id);
    if (index === -1) throw new Error('Recurring expense not found');

    this.recurringExpenses[index] = { ...this.recurringExpenses[index], ...updates };
    this.saveRecurringExpenses();
    return this.recurringExpenses[index];
  }

  async deleteRecurringExpense(id: string): Promise<void> {
    this.recurringExpenses = this.recurringExpenses.filter(expense => expense.id !== id);
    this.saveRecurringExpenses();
  }

  // Process recurring expenses (should be called by a scheduler)
  async processRecurringExpenses(): Promise<void> {
    const today = new Date();

    for (const recurringExpense of this.recurringExpenses) {
      if (!recurringExpense.isActive) continue;

      const lastProcessed = new Date(recurringExpense.lastProcessed || recurringExpense.startDate);
      const shouldProcess = this.shouldProcessRecurringExpense(recurringExpense, lastProcessed, today);

      if (shouldProcess) {
        await this.addExpense({
          description: recurringExpense.description,
          amount: recurringExpense.amount,
          category: recurringExpense.category,
          vendor: recurringExpense.vendor,
          date: today.toISOString().split('T')[0],
          paymentMethod: recurringExpense.paymentMethod,
          notes: `Auto-generated from recurring expense: ${recurringExpense.description}`
        });

        // Update last processed date
        await this.updateRecurringExpense(recurringExpense.id, {
          lastProcessed: today.toISOString()
        });
      }
    }
  }

  private shouldProcessRecurringExpense(
    recurringExpense: RecurringExpense,
    lastProcessed: Date,
    today: Date
  ): boolean {
    const daysSinceLastProcessed = Math.floor((today.getTime() - lastProcessed.getTime()) / (1000 * 60 * 60 * 24));

    switch (recurringExpense.frequency) {
      case 'daily':
        return daysSinceLastProcessed >= 1;
      case 'weekly':
        return daysSinceLastProcessed >= 7;
      case 'monthly':
        return daysSinceLastProcessed >= 30;
      case 'quarterly':
        return daysSinceLastProcessed >= 90;
      case 'yearly':
        return daysSinceLastProcessed >= 365;
      default:
        return false;
    }
  }

  // Notifications Management
  async getNotifications(): Promise<ExpenseNotification[]> {
    return this.notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async addNotification(notification: Omit<ExpenseNotification, 'id' | 'createdAt' | 'isRead'>): Promise<ExpenseNotification> {
    const newNotification: ExpenseNotification = {
      ...notification,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      isRead: false
    };
    this.notifications.push(newNotification);
    this.saveNotifications();
    return newNotification;
  }

  async markNotificationAsRead(id: string): Promise<void> {
    const notification = this.notifications.find(n => n.id === id);
    if (notification) {
      notification.isRead = true;
      this.saveNotifications();
    }
  }

  async deleteNotification(id: string): Promise<void> {
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.saveNotifications();
  }

  // Advanced Analytics
  async getExpenseAnalytics(filters?: ExpenseFilter): Promise<ExpenseAnalytics> {
    const expenses = await this.getExpenses(filters);
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);

    // Category breakdown
    const categoryBreakdown = expenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    // Monthly trends
    const monthlyTrends = expenses.reduce((acc, expense) => {
      const month = new Date(expense.date).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    // Vendor analysis
    const vendorAnalysis = expenses.reduce((acc, expense) => {
      acc[expense.vendor] = (acc[expense.vendor] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    // Payment method analysis
    const paymentMethodAnalysis = expenses.reduce((acc, expense) => {
      acc[expense.paymentMethod] = (acc[expense.paymentMethod] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    // Top expenses
    const topExpenses = expenses
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // Average daily expenses
    const dailyExpenses = expenses.reduce((acc, expense) => {
      acc[expense.date] = (acc[expense.date] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    const averageDailyExpense = Object.values(dailyExpenses).length > 0
      ? Object.values(dailyExpenses).reduce((sum, amount) => sum + amount, 0) / Object.values(dailyExpenses).length
      : 0;

    return {
      totalExpenses,
      categoryBreakdown,
      monthlyTrends,
      vendorAnalysis,
      paymentMethodAnalysis,
      topExpenses,
      averageDailyExpense,
      expenseCount: expenses.length,
      averageExpense: expenses.length > 0 ? totalExpenses / expenses.length : 0
    };
  }

  // Export Functionality
  async exportToCSV(filters?: ExpenseFilter): Promise<string> {
    const expensesData = await this.getExpenses(filters);
    const headers = ['Date', 'Description', 'Amount', 'Category', 'Vendor', 'Payment Method', 'Notes'];
    const csvContent = [
      headers.join(','),
      ...expensesData.map(expense => [
        expense.date,
        `"${expense.description}"`,
        expense.amount,
        expense.category,
        `"${expense.vendor}"`,
        expense.paymentMethod,
        `"${expense.notes || ''}"`
      ].join(','))
    ].join('\n');

    return csvContent;
  }

  async exportToJSON(filters?: ExpenseFilter): Promise<string> {
    const expensesData = await this.getExpenses(filters);
    return JSON.stringify(expensesData, null, 2);
  }

  // Generate PDF Report (simplified - in real app, use a PDF library)
  async generatePDFReport(filters?: ExpenseFilter): Promise<string> {
    const analytics = await this.getExpenseAnalytics(filters);
    const expensesData = await this.getExpenses(filters);

    // This would typically use a PDF library like jsPDF
    // For now, return a formatted string that could be converted to PDF
    const report = `
      EXPENSE REPORT
      Generated: ${new Date().toLocaleDateString()}
      
      SUMMARY:
      Total Expenses: $${analytics.totalExpenses.toFixed(2)}
      Number of Expenses: ${analytics.expenseCount}
      Average Expense: $${analytics.averageExpense.toFixed(2)}
      Average Daily Expense: $${analytics.averageDailyExpense.toFixed(2)}
      
      CATEGORY BREAKDOWN:
      ${Object.entries(analytics.categoryBreakdown)
        .map(([category, amount]) => `${category}: $${amount.toFixed(2)}`)
        .join('\n')}
      
      TOP EXPENSES:
      ${analytics.topExpenses
        .slice(0, 5)
        .map(expense => `${expense.date} - ${expense.description}: $${expense.amount}`)
        .join('\n')}
    `;

    return report;
  }

  // Data Persistence - Only for recurring expenses and notifications (not business data)

  private loadRecurringExpenses(): void {
    const stored = localStorage.getItem('recurringExpenses');
    if (stored) {
      this.recurringExpenses = JSON.parse(stored);
    }
  }

  private saveRecurringExpenses(): void {
    localStorage.setItem('recurringExpenses', JSON.stringify(this.recurringExpenses));
  }

  private loadNotifications(): void {
    const stored = localStorage.getItem('expenseNotifications');
    if (stored) {
      this.notifications = JSON.parse(stored);
    }
  }

  private saveNotifications(): void {
    localStorage.setItem('expenseNotifications', JSON.stringify(this.notifications));
  }

  private updateAnalytics(): void {
    // Trigger analytics update events
    window.dispatchEvent(new CustomEvent('expenseAnalyticsUpdated'));
  }

  // Utility Methods
  getCategories(): string[] {
    return Object.values(ExpenseCategory);
  }

  async getVendors(): Promise<string[]> {
    try {
      const expenses = await this.getExpenses();
      const vendors = new Set(expenses.map((expense: Expense) => expense.vendor));
      return Array.from(vendors).sort();
    } catch (error) {
      console.error('Error getting vendors:', error);
      return [];
    }
  }

  async getPaymentMethods(): Promise<string[]> {
    try {
      const expenses = await this.getExpenses();
      const methods = new Set(expenses.map((expense: Expense) => expense.paymentMethod));
      return Array.from(methods).sort();
    } catch (error) {
      console.error('Error getting payment methods:', error);
      return [];
    }
  }
}

export const expenseService = new ExpenseService(); 