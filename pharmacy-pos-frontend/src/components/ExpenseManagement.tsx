import React, { useEffect, useState } from 'react';
import { Expense, ExpenseCategory, ExpenseAnalytics, ExpenseFilter, RecurringExpense, ExpenseNotification } from '../types/expense';
import { expenseService } from '../services/expenseService';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const paymentMethods: { value: string; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'check', label: 'Check' },
  { value: 'digital_wallet', label: 'Digital Wallet' }
];

const colors = {
  primary: {
    blue: 'rgb(59, 130, 246)',
    blueLight: 'rgba(59, 130, 246, 0.1)',
    navy: 'rgb(30, 58, 138)',
    slate: 'rgb(71, 85, 105)',
    blueGray: 'rgb(100, 116, 139)'
  },
  success: {
    green: 'rgb(34, 197, 94)',
    greenLight: 'rgba(34, 197, 94, 0.1)'
  },
  warning: {
    yellow: 'rgb(245, 158, 11)',
    yellowLight: 'rgba(245, 158, 11, 0.1)'
  },
  danger: {
    red: 'rgb(239, 68, 68)',
    redLight: 'rgba(239, 68, 68, 0.1)'
  },
  accent: [
    'rgba(59, 130, 246, 0.8)',
    'rgba(34, 197, 94, 0.8)',
    'rgba(245, 158, 11, 0.8)',
    'rgba(168, 85, 247, 0.8)',
    'rgba(236, 72, 153, 0.8)',
    'rgba(100, 116, 139, 0.8)',
    'rgba(30, 58, 138, 0.8)'
  ]
};

function formatCurrency(amount: number) {
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.round(amount || 0));
  
  return `Tsh ${formattedNumber}`;
}

const ExpenseManagement: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [analytics, setAnalytics] = useState<ExpenseAnalytics | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'all'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [form, setForm] = useState<Partial<Expense>>({});
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [filters, setFilters] = useState<ExpenseFilter>({});
  const [vendors, setVendors] = useState<string[]>([]);
  const [availablePaymentMethods, setAvailablePaymentMethods] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'expenses' | 'recurring' | 'analytics'>('expenses');
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([]);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [editingRecurringExpense, setEditingRecurringExpense] = useState<RecurringExpense | null>(null);
  const [recurringForm, setRecurringForm] = useState<Partial<RecurringExpense>>({});
  const [notifications, setNotifications] = useState<ExpenseNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profitImpact, setProfitImpact] = useState({
    grossProfit: 0,
    netProfit: 0,
    expenseRatio: 0,
    profitMargin: 0
  });

  useEffect(() => {
    loadData();
    loadRecurringExpenses();
    loadNotifications();
  }, []);

  useEffect(() => {
    calculateProfitImpact();
  }, [analytics]);

  const loadData = async () => {
    setLoading(true);
    const [exp, cats, anal, vend, pm] = await Promise.all([
      expenseService.getExpenses(filters),
      Promise.resolve(Object.values(ExpenseCategory)),
      expenseService.getExpenseAnalytics(filters),
      Promise.resolve(expenseService.getVendors()),
      Promise.resolve(expenseService.getPaymentMethods())
    ]);
    setExpenses(exp);
    setCategories(cats);
    setAnalytics(anal);
    setVendors(vend);
    setAvailablePaymentMethods(pm);
    setLoading(false);
  };

  const loadRecurringExpenses = async () => {
    const recurring = await expenseService.getRecurringExpenses();
    setRecurringExpenses(recurring);
  };

  const loadNotifications = async () => {
    const notifs = await expenseService.getNotifications();
    setNotifications(notifs);
    setUnreadCount(notifs.filter(n => !n.isRead).length);
  };

  const handleOpenModal = (expense?: Expense) => {
    setEditingExpense(expense || null);
    setForm(expense ? { ...expense } : {});
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingExpense(null);
    setForm({});
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (editingExpense) {
      await expenseService.updateExpense(editingExpense.id, form);
    } else {
      await expenseService.addExpense({
        ...form,
        category: form.category as ExpenseCategory || categories[0],
        amount: Number(form.amount) || 0,
        date: form.date || new Date().toISOString().split('T')[0],
        paymentMethod: form.paymentMethod as string || 'cash',
        vendor: form.vendor || '',
        description: form.description || '',
      });
    }
    handleCloseModal();
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this expense?')) {
      await expenseService.deleteExpense(id);
      loadData();
    }
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const csvContent = await expenseService.exportToCSV();
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportJSON = async () => {
    setExporting(true);
    try {
      const jsonContent = await expenseService.exportToJSON();
      const blob = new Blob([jsonContent], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const doc = new jsPDF();
      
      // Add title
      doc.setFontSize(20);
      doc.text('Expense Report', 14, 22);
      doc.setFontSize(12);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 32);
      
      // Add summary section
      if (analytics) {
        doc.setFontSize(14);
        doc.text('Summary', 14, 45);
        doc.setFontSize(10);
        doc.text(`Total Expenses: Tsh ${Math.round(analytics.totalExpenses).toLocaleString()}`, 14, 55);
        doc.text(`Number of Expenses: ${analytics.expenseCount}`, 14, 62);
        doc.text(`Average Expense: Tsh ${Math.round(analytics.averageExpense).toLocaleString()}`, 14, 69);
      doc.text(`Average Daily Expense: Tsh ${Math.round(analytics.averageDailyExpense).toLocaleString()}`, 14, 76);
      }
      
      // Add expenses table
      const tableData = filteredExpenses.map(exp => [
        new Date(exp.date).toLocaleDateString(),
        exp.description,
        exp.category,
                    `Tsh ${Math.round(Number(exp.amount)).toLocaleString()}`,
        exp.vendor,
        exp.paymentMethod
      ]);
      
      (doc as any).autoTable({
        startY: 90,
        head: [['Date', 'Description', 'Category', 'Amount', 'Vendor', 'Payment Method']],
        body: tableData,
        theme: 'grid',
        headStyles: {
          fillColor: [59, 130, 246],
          textColor: 255,
          fontSize: 10
        },
        styles: {
          fontSize: 9
        },
        columnStyles: {
          0: { cellWidth: 25 },
          1: { cellWidth: 40 },
          2: { cellWidth: 25 },
          3: { cellWidth: 25 },
          4: { cellWidth: 30 },
          5: { cellWidth: 30 }
        }
      });
      
      // Add category breakdown chart
      if (analytics && Object.keys(analytics.categoryBreakdown).length > 0) {
        const finalY = (doc as any).lastAutoTable.finalY + 10;
        doc.setFontSize(14);
        doc.text('Category Breakdown', 14, finalY);
        
        const categoryData = Object.entries(analytics.categoryBreakdown).map(([category, amount]) => [
          category,
                      `Tsh ${Math.round(Number(amount)).toLocaleString()}`
        ]);
        
        (doc as any).autoTable({
          startY: finalY + 5,
          head: [['Category', 'Amount']],
          body: categoryData,
          theme: 'striped',
          headStyles: {
            fillColor: [34, 197, 94],
            textColor: 255,
            fontSize: 10
          },
          styles: {
            fontSize: 9
          }
        });
      }
      
      // Save the PDF
      doc.save(`expense_report_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const workbook = XLSX.utils.book_new();
      
      // Expenses sheet
      const expensesData = filteredExpenses.map(exp => ({
        Date: new Date(exp.date).toLocaleDateString(),
        Description: exp.description,
        Category: exp.category,
        Amount: exp.amount,
        Vendor: exp.vendor,
        'Payment Method': exp.paymentMethod,
        Notes: exp.notes || '',
        'Created At': new Date(exp.createdAt).toLocaleDateString()
      }));
      
      const expensesSheet = XLSX.utils.json_to_sheet(expensesData);
      XLSX.utils.book_append_sheet(workbook, expensesSheet, 'Expenses');
      
      // Analytics summary sheet
      if (analytics) {
        const analyticsData = [
          { Metric: 'Total Expenses', Value: analytics.totalExpenses },
          { Metric: 'Expense Count', Value: analytics.expenseCount },
          { Metric: 'Average Expense', Value: analytics.averageExpense },
          { Metric: 'Average Daily Expense', Value: analytics.averageDailyExpense }
        ];
        
        const analyticsSheet = XLSX.utils.json_to_sheet(analyticsData);
        XLSX.utils.book_append_sheet(workbook, analyticsSheet, 'Analytics');
        
        // Category breakdown sheet
        const categoryData = Object.entries(analytics.categoryBreakdown).map(([category, amount]) => ({
          Category: category,
          Amount: amount,
          Percentage: ((amount / analytics.totalExpenses) * 100).toFixed(2) + '%'
        }));
        
        const categorySheet = XLSX.utils.json_to_sheet(categoryData);
        XLSX.utils.book_append_sheet(workbook, categorySheet, 'Category Breakdown');
        
        // Vendor analysis sheet
        const vendorData = Object.entries(analytics.vendorAnalysis).map(([vendor, amount]) => ({
          Vendor: vendor,
          Amount: amount,
          Percentage: ((amount / analytics.totalExpenses) * 100).toFixed(2) + '%'
        }));
        
        const vendorSheet = XLSX.utils.json_to_sheet(vendorData);
        XLSX.utils.book_append_sheet(workbook, vendorSheet, 'Vendor Analysis');
      }
      
      // Save the Excel file
      XLSX.writeFile(workbook, `expenses_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleFilterChange = (key: keyof ExpenseFilter, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleApplyFilters = () => {
    loadData();
  };

  const handleClearFilters = () => {
    setFilters({});
    setSearch('');
    setSelectedCategory('all');
    loadData();
  };

  const handleOpenRecurringModal = (expense?: RecurringExpense) => {
    setEditingRecurringExpense(expense || null);
    setRecurringForm(expense ? { ...expense } : {});
    setShowRecurringModal(true);
  };

  const handleCloseRecurringModal = () => {
    setShowRecurringModal(false);
    setEditingRecurringExpense(null);
    setRecurringForm({});
  };

  const handleRecurringFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setRecurringForm(prev => ({ ...prev, [name]: checked }));
    } else {
      setRecurringForm(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSaveRecurringExpense = async () => {
    if (editingRecurringExpense) {
      await expenseService.updateRecurringExpense(editingRecurringExpense.id, recurringForm);
    } else {
      await expenseService.addRecurringExpense({
        ...recurringForm,
        category: recurringForm.category as ExpenseCategory || categories[0],
        amount: Number(recurringForm.amount) || 0,
        frequency: recurringForm.frequency || 'monthly',
        startDate: recurringForm.startDate || new Date().toISOString().split('T')[0],
        paymentMethod: recurringForm.paymentMethod || 'cash',
        vendor: recurringForm.vendor || '',
        description: recurringForm.description || '',
        isActive: recurringForm.isActive !== undefined ? recurringForm.isActive : true,
      });
    }
    handleCloseRecurringModal();
    loadRecurringExpenses();
  };

  const handleDeleteRecurringExpense = async (id: string) => {
    if (window.confirm('Delete this recurring expense?')) {
      await expenseService.deleteRecurringExpense(id);
      loadRecurringExpenses();
    }
  };

  const handleToggleRecurringExpense = async (id: string, isActive: boolean) => {
    await expenseService.updateRecurringExpense(id, { isActive: !isActive });
    loadRecurringExpenses();
  };

  const handleMarkNotificationAsRead = async (id: string) => {
    await expenseService.markNotificationAsRead(id);
    loadNotifications();
  };

  const handleDeleteNotification = async (id: string) => {
    await expenseService.deleteNotification(id);
    loadNotifications();
  };

  const getNotificationIcon = (type: ExpenseNotification['type']) => {
    switch (type) {
      case 'expense_limit':
        return '💰';
      case 'recurring_due':
        return '🔄';
      case 'budget_alert':
        return '⚠️';
      case 'vendor_payment':
        return '🏢';
      case 'system':
        return '⚙️';
      default:
        return '📢';
    }
  };

  const getNotificationColor = (severity: ExpenseNotification['severity']) => {
    switch (severity) {
      case 'error':
        return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20';
      case 'info':
        return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20';
      default:
        return 'text-slate-600 bg-slate-50 dark:bg-slate-900/20';
    }
  };

  const calculateProfitImpact = () => {
    if (analytics) {
      // Mock data - in real app, this would come from sales/revenue data
      const totalRevenue = 50000; // This would be fetched from sales analytics
      const grossProfit = totalRevenue - analytics.totalExpenses;
      const netProfit = grossProfit * 0.8; // Assuming 20% taxes/other expenses
      const expenseRatio = (analytics.totalExpenses / totalRevenue) * 100;
      const profitMargin = (netProfit / totalRevenue) * 100;

      setProfitImpact({
        grossProfit,
        netProfit,
        expenseRatio,
        profitMargin
      });
    }
  };

  // Filtering
  const filteredExpenses = expenses.filter(exp => {
    const matchesSearch = search === '' || 
      exp.description.toLowerCase().includes(search.toLowerCase()) ||
      exp.vendor.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || exp.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const expenseTrendsData = analytics ? {
    labels: Object.keys(analytics.monthlyTrends),
    datasets: [
      {
        label: 'Monthly Expenses',
        data: Object.values(analytics.monthlyTrends),
        borderColor: colors.primary.blue,
        backgroundColor: colors.primary.blueLight,
        borderWidth: 3,
        tension: 0.4,
        pointBackgroundColor: colors.primary.blue,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
        fill: true,
      }
    ]
  } : undefined;

  const categoryBreakdownData = analytics ? {
    labels: Object.keys(analytics.categoryBreakdown),
    datasets: [
      {
        label: 'Expenses by Category',
        data: Object.values(analytics.categoryBreakdown),
        backgroundColor: colors.accent,
        borderColor: colors.accent.map(c => c.replace('0.8', '1')),
        borderWidth: 2,
      }
    ]
  } : undefined;

  const vendorData = analytics ? {
    labels: Object.keys(analytics.vendorAnalysis),
    datasets: [
      {
        label: 'Vendor Spend',
        data: Object.values(analytics.vendorAnalysis),
        backgroundColor: colors.accent,
        borderColor: colors.accent.map(c => c.replace('0.8', '1')),
        borderWidth: 2,
      }
    ]
  } : undefined;

  const paymentMethodData = analytics ? {
    labels: Object.keys(analytics.paymentMethodAnalysis),
    datasets: [
      {
        label: 'Payment Methods',
        data: Object.values(analytics.paymentMethodAnalysis),
        backgroundColor: colors.accent,
        borderColor: colors.accent.map(c => c.replace('0.8', '1')),
        borderWidth: 2,
      }
    ]
  } : undefined;

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
        {analytics && (
          <div className="mb-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700 flex flex-col">
              <div className="text-xs text-slate-500 mb-2">Expense Trends</div>
              <div className="h-40">
                <Line data={expenseTrendsData!} options={{responsive: true, plugins: {legend: {display: false}}}} />
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700 flex flex-col">
              <div className="text-xs text-slate-500 mb-2">Category Breakdown</div>
              <div className="h-40">
                <Doughnut data={categoryBreakdownData!} options={{responsive: true, plugins: {legend: {position: 'bottom'}}}} />
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700 flex flex-col">
              <div className="text-xs text-slate-500 mb-2">Top Vendors</div>
              <div className="h-40">
                <Bar data={vendorData!} options={{responsive: true, plugins: {legend: {display: false}}}} />
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700 flex flex-col">
              <div className="text-xs text-slate-500 mb-2">Payment Methods</div>
              <div className="h-40">
                <Doughnut data={paymentMethodData!} options={{responsive: true, plugins: {legend: {position: 'bottom'}}}} />
              </div>
            </div>
          </div>
        )}
        {/* Dashboard */}
        <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 mb-1">Total Expenses</div>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{formatCurrency(analytics?.totalExpenses || 0)}</div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 mb-1">Average Daily Expense</div>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{formatCurrency(analytics?.averageDailyExpense || 0)}</div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 mb-1">Expense Count</div>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{analytics?.expenseCount}</div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 mb-1">Average Expense</div>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{formatCurrency(analytics?.averageExpense || 0)}</div>
          </div>
        </div>

        {/* Basic Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search expenses..."
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <select
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value === 'all' ? 'all' : e.target.value as ExpenseCategory)}
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <button
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            >
              {showAdvancedFilters ? 'Hide' : 'Show'} Advanced Filters
            </button>
          </div>
          <div className="flex gap-2">
            {/* Notifications Button */}
            <div className="relative">
              <button
                className="relative px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                🔔 Notifications
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              
              {/* Notifications Panel */}
              {showNotifications && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 z-50 max-h-96 overflow-y-auto">
                  <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Notifications</h3>
                  </div>
                  <div className="p-2">
                    {notifications.length === 0 ? (
                      <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                        No notifications
                      </div>
                    ) : (
                      notifications.map(notification => (
                        <div
                          key={notification.id}
                          className={`p-3 rounded-lg mb-2 border-l-4 ${
                            notification.isRead 
                              ? 'bg-slate-50 dark:bg-slate-700 border-slate-300 dark:border-slate-600' 
                              : 'bg-white dark:bg-slate-800 border-blue-500'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-lg">{getNotificationIcon(notification.type)}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <h4 className={`text-sm font-medium ${notification.isRead ? 'text-slate-600 dark:text-slate-300' : 'text-slate-900 dark:text-white'}`}>
                                  {notification.title}
                                </h4>
                                <div className="flex gap-1">
                                  {!notification.isRead && (
                                    <button
                                      className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                                      onClick={() => handleMarkNotificationAsRead(notification.id)}
                                    >
                                      Mark Read
                                    </button>
                                  )}
                                  <button
                                    className="text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                                    onClick={() => handleDeleteNotification(notification.id)}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                              <p className={`text-xs mt-1 ${notification.isRead ? 'text-slate-500 dark:text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>
                                {notification.message}
                              </p>
                              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                                {new Date(notification.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            
            <button
              className="bg-green-600 hover:bg-green-700 text-white font-semibold px-3 py-2 rounded-lg shadow text-sm transition disabled:opacity-50"
              onClick={handleExportCSV}
              disabled={exporting}
            >
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
            <button
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-3 py-2 rounded-lg shadow text-sm transition disabled:opacity-50"
              onClick={handleExportJSON}
              disabled={exporting}
            >
              {exporting ? 'Exporting...' : 'Export JSON'}
            </button>
            <button
              className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-3 py-2 rounded-lg shadow text-sm transition disabled:opacity-50"
              onClick={handleExportExcel}
              disabled={exporting}
            >
              {exporting ? 'Exporting...' : 'Export Excel'}
            </button>
            <button
              className="bg-red-600 hover:bg-red-700 text-white font-semibold px-3 py-2 rounded-lg shadow text-sm transition disabled:opacity-50"
              onClick={handleExportPDF}
              disabled={exporting}
            >
              {exporting ? 'Exporting...' : 'Export PDF'}
            </button>
            <button
              className="bg-blue-700 hover:bg-blue-800 text-white font-semibold px-4 py-2 rounded-lg shadow text-sm transition"
              onClick={() => handleOpenModal()}
            >
              + Add Expense
            </button>
          </div>
        </div>

        {/* Advanced Filters */}
        {showAdvancedFilters && (
          <div className="mb-6 bg-white dark:bg-slate-800 rounded-lg shadow border border-slate-200 dark:border-slate-700 p-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Advanced Filters</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Date Range */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date From</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={filters.dateFrom || ''}
                  onChange={e => handleFilterChange('dateFrom', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date To</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={filters.dateTo || ''}
                  onChange={e => handleFilterChange('dateTo', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Min Amount</label>
                <input
                  type="number"
                  placeholder="0.00"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={filters.minAmount || ''}
                  onChange={e => handleFilterChange('minAmount', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Max Amount</label>
                <input
                  type="number"
                  placeholder="0.00"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={filters.maxAmount || ''}
                  onChange={e => handleFilterChange('maxAmount', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Vendor</label>
                <select
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={filters.vendor || ''}
                  onChange={e => handleFilterChange('vendor', e.target.value || undefined)}
                >
                  <option value="">All Vendors</option>
                  {vendors.map(vendor => (
                    <option key={vendor} value={vendor}>{vendor}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Method</label>
                <select
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={filters.paymentMethod || ''}
                  onChange={e => handleFilterChange('paymentMethod', e.target.value || undefined)}
                >
                  <option value="">All Payment Methods</option>
                  {availablePaymentMethods.map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg shadow text-sm transition"
                onClick={handleApplyFilters}
              >
                Apply Filters
              </button>
              <button
                className="bg-slate-600 hover:bg-slate-700 text-white font-semibold px-4 py-2 rounded-lg shadow text-sm transition"
                onClick={handleClearFilters}
              >
                Clear All
              </button>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="mb-6">
          <div className="border-b border-slate-200 dark:border-slate-700">
            <nav className="-mb-px flex space-x-8">
              <button
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'expenses'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-300'
                }`}
                onClick={() => setActiveTab('expenses')}
              >
                Expenses
              </button>
              <button
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'recurring'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-300'
                }`}
                onClick={() => setActiveTab('recurring')}
              >
                Recurring Expenses
              </button>
              <button
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'analytics'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-300'
                }`}
                onClick={() => setActiveTab('analytics')}
              >
                Analytics Dashboard
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'expenses' && (
          <>
            {/* Expenses Controls */}
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Expenses</h2>
              <button
                className="bg-blue-700 hover:bg-blue-800 text-white font-semibold px-4 py-2 rounded-lg shadow text-sm transition"
                onClick={() => handleOpenModal()}
              >
                + Add Expense
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-lg shadow border border-slate-200 dark:border-slate-700">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-700">
                    <th className="px-3 py-2 text-left font-semibold">Date</th>
                    <th className="px-3 py-2 text-left font-semibold">Description</th>
                    <th className="px-3 py-2 text-left font-semibold">Category</th>
                    <th className="px-3 py-2 text-left font-semibold">Amount</th>
                    <th className="px-3 py-2 text-left font-semibold">Vendor</th>
                    <th className="px-3 py-2 text-left font-semibold">Payment Method</th>
                    <th className="px-3 py-2 text-left font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-6 text-slate-400">No expenses found.</td>
                    </tr>
                  )}
                  {filteredExpenses.map(exp => (
                    <tr key={exp.id} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                      <td className="px-3 py-2 whitespace-nowrap">{new Date(exp.date).toLocaleDateString()}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{exp.description}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{exp.category}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-blue-700 dark:text-blue-300 font-semibold">{formatCurrency(exp.amount)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{exp.vendor}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{exp.paymentMethod}</td>
                      <td className="px-3 py-2 whitespace-nowrap flex gap-2">
                        <button
                          className="text-blue-600 hover:underline text-xs"
                          onClick={() => handleOpenModal(exp)}
                        >Edit</button>
                        <button
                          className="text-red-600 hover:underline text-xs"
                          onClick={() => handleDelete(exp.id)}
                        >Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'recurring' && (
          <div className="space-y-6">
            {/* Recurring Expenses Controls */}
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Recurring Expenses</h2>
              <button
                className="bg-blue-700 hover:bg-blue-800 text-white font-semibold px-4 py-2 rounded-lg shadow text-sm transition"
                onClick={() => handleOpenRecurringModal()}
              >
                + Add Recurring Expense
              </button>
            </div>

            {/* Recurring Expenses Table */}
            <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-lg shadow border border-slate-200 dark:border-slate-700">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-700">
                    <th className="px-3 py-2 text-left font-semibold">Description</th>
                    <th className="px-3 py-2 text-left font-semibold">Amount</th>
                    <th className="px-3 py-2 text-left font-semibold">Category</th>
                    <th className="px-3 py-2 text-left font-semibold">Frequency</th>
                    <th className="px-3 py-2 text-left font-semibold">Vendor</th>
                    <th className="px-3 py-2 text-left font-semibold">Status</th>
                    <th className="px-3 py-2 text-left font-semibold">Next Due</th>
                    <th className="px-3 py-2 text-left font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recurringExpenses.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-6 text-slate-400">No recurring expenses found.</td>
                    </tr>
                  )}
                  {recurringExpenses.map(exp => (
                    <tr key={exp.id} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                      <td className="px-3 py-2 whitespace-nowrap">{exp.description}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-blue-700 dark:text-blue-300 font-semibold">
                        Tsh {Math.round(Number(exp.amount)).toLocaleString()}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{exp.category}</td>
                      <td className="px-3 py-2 whitespace-nowrap capitalize">{exp.frequency}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{exp.vendor}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <button
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            exp.isActive
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}
                          onClick={() => handleToggleRecurringExpense(exp.id, exp.isActive)}
                        >
                          {exp.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {exp.lastProcessed ? new Date(exp.lastProcessed).toLocaleDateString() : 'Not processed'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap flex gap-2">
                        <button
                          className="text-blue-600 hover:underline text-xs"
                          onClick={() => handleOpenRecurringModal(exp)}
                        >
                          Edit
                        </button>
                        <button
                          className="text-red-600 hover:underline text-xs"
                          onClick={() => handleDeleteRecurringExpense(exp.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Analytics Dashboard Header */}
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Analytics Dashboard</h2>
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Last updated: {new Date().toLocaleString()}
              </div>
            </div>

            {/* Business Impact Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500 mb-1">Gross Profit</div>
                <div className="text-2xl font-bold text-green-700 dark:text-green-300">
                  Tsh {profitImpact.grossProfit.toLocaleString()}
                </div>
                <div className="text-xs text-slate-400 mt-1">After expenses</div>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500 mb-1">Net Profit</div>
                <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                  Tsh {profitImpact.netProfit.toLocaleString()}
                </div>
                <div className="text-xs text-slate-400 mt-1">After taxes</div>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500 mb-1">Expense Ratio</div>
                <div className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                  {profitImpact.expenseRatio.toFixed(1)}%
                </div>
                <div className="text-xs text-slate-400 mt-1">Of total revenue</div>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500 mb-1">Profit Margin</div>
                <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                  {profitImpact.profitMargin.toFixed(1)}%
                </div>
                <div className="text-xs text-slate-400 mt-1">Net profit margin</div>
              </div>
            </div>

            {/* Expense Trends Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Expense Trends</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Monthly Average</span>
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      Tsh {Math.round(analytics ? Number(analytics.totalExpenses / 12) : 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Daily Average</span>
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      Tsh {Math.round(analytics ? Number(analytics.averageDailyExpense) : 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Expense Count</span>
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {analytics ? analytics.expenseCount : 0}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Top Categories</h3>
                <div className="space-y-2">
                  {analytics && Object.entries(analytics.categoryBreakdown)
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 5)
                    .map(([category, amount]) => (
                      <div key={category} className="flex justify-between items-center">
                        <span className="text-sm text-slate-600 dark:text-slate-400">{category}</span>
                        <span className="text-sm font-medium text-slate-900 dark:text-white">
                          Tsh {Math.round(Number(amount)).toLocaleString()}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Recommendations */}
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 border border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Recommendations</h3>
              <div className="space-y-3">
                {profitImpact.expenseRatio > 70 && (
                  <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <span className="text-red-500">⚠️</span>
                    <div>
                      <h4 className="text-sm font-medium text-red-800 dark:text-red-200">High Expense Ratio</h4>
                      <p className="text-xs text-red-600 dark:text-red-300 mt-1">
                        Your expense ratio is {profitImpact.expenseRatio.toFixed(1)}%. Consider reducing costs to improve profitability.
                      </p>
                    </div>
                  </div>
                )}
                {analytics && analytics.averageExpense > 1000 && (
                  <div className="flex items-start gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                    <span className="text-yellow-500">💰</span>
                    <div>
                      <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">High Average Expense</h4>
                      <p className="text-xs text-yellow-600 dark:text-yellow-300 mt-1">
                        Average expense is Tsh {Math.round(Number(analytics.averageExpense)).toLocaleString()}. Review large expenses for optimization opportunities.
                      </p>
                    </div>
                  </div>
                )}
                {recurringExpenses.length > 0 && (
                  <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <span className="text-blue-500">🔄</span>
                    <div>
                      <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200">Recurring Expenses</h4>
                      <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                        You have {recurringExpenses.length} recurring expenses. Monitor these for cost optimization opportunities.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow-lg p-6 w-full max-w-lg border border-slate-200 dark:border-slate-700 relative">
              <button
                className="absolute top-2 right-2 text-slate-400 hover:text-red-500 text-xl"
                onClick={handleCloseModal}
                aria-label="Close"
              >
                &times;
              </button>
              <h2 className="text-lg font-bold mb-4 text-slate-900 dark:text-white">{editingExpense ? 'Edit Expense' : 'Add Expense'}</h2>
              <div className="space-y-3">
                <input
                  type="text"
                  name="description"
                  placeholder="Description"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={form.description || ''}
                  onChange={handleFormChange}
                />
                <input
                  type="number"
                  name="amount"
                  placeholder="Amount"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={form.amount || ''}
                  onChange={handleFormChange}
                />
                <select
                  name="category"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={form.category || ''}
                  onChange={handleFormChange}
                >
                  <option value="">Select Category</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <input
                  type="text"
                  name="vendor"
                  placeholder="Vendor"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={form.vendor || ''}
                  onChange={handleFormChange}
                />
                <input
                  type="date"
                  name="date"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={form.date ? new Date(form.date).toISOString().split('T')[0] : ''}
                  onChange={handleFormChange}
                />
                <select
                  name="paymentMethod"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={form.paymentMethod || ''}
                  onChange={handleFormChange}
                >
                  <option value="">Select Payment Method</option>
                  {availablePaymentMethods.map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
                <textarea
                  name="notes"
                  placeholder="Notes"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                  value={form.notes || ''}
                  onChange={handleFormChange}
                />
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>
                <button
                  className="bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-lg font-semibold shadow"
                  onClick={handleSave}
                >
                  {editingExpense ? 'Update' : 'Add'} Expense
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Recurring Expense Modal */}
        {showRecurringModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
                  {editingRecurringExpense ? 'Edit' : 'Add'} Recurring Expense
                </h2>
                <div className="space-y-4">
                  <input
                    type="text"
                    name="description"
                    placeholder="Description"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={recurringForm.description || ''}
                    onChange={handleRecurringFormChange}
                  />
                  <input
                    type="number"
                    name="amount"
                    placeholder="Amount"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={recurringForm.amount || ''}
                    onChange={handleRecurringFormChange}
                  />
                  <select
                    name="category"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={recurringForm.category || ''}
                    onChange={handleRecurringFormChange}
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <select
                    name="frequency"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={recurringForm.frequency || ''}
                    onChange={handleRecurringFormChange}
                  >
                    <option value="">Select Frequency</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                  <input
                    type="text"
                    name="vendor"
                    placeholder="Vendor"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={recurringForm.vendor || ''}
                    onChange={handleRecurringFormChange}
                  />
                  <input
                    type="date"
                    name="startDate"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={recurringForm.startDate ? new Date(recurringForm.startDate).toISOString().split('T')[0] : ''}
                    onChange={handleRecurringFormChange}
                  />
                  <select
                    name="paymentMethod"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={recurringForm.paymentMethod || ''}
                    onChange={handleRecurringFormChange}
                  >
                    <option value="">Select Payment Method</option>
                    {availablePaymentMethods.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                  <textarea
                    name="notes"
                    placeholder="Notes"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={recurringForm.notes || ''}
                    onChange={handleRecurringFormChange}
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={recurringForm.isActive !== undefined ? recurringForm.isActive : true}
                      onChange={handleRecurringFormChange}
                    />
                    <label className="text-sm text-slate-700 dark:text-slate-200">Active</label>
                  </div>
                </div>
                <div className="mt-6 flex justify-end gap-2">
                  <button
                    className="px-4 py-2 text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    onClick={handleCloseRecurringModal}
                  >
                    Cancel
                  </button>
                  <button
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg shadow text-sm transition"
                    onClick={handleSaveRecurringExpense}
                  >
                    {editingRecurringExpense ? 'Update' : 'Create'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
  );
};

export default ExpenseManagement; 