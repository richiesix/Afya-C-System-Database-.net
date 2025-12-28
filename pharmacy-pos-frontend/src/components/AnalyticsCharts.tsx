import React from 'react';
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
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { SalesReport, InventoryReport } from '../types';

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

interface AnalyticsChartsProps {
  salesReport: SalesReport | null;
  inventoryReport: InventoryReport | null;
}

const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ salesReport, inventoryReport }) => {
  const formatCurrency = (amount: number) => {
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount || 0));
    
    return `Tsh ${formattedNumber}`;
  };

  // Enhanced color palette using project colors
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
    ]
  };

  const salesChartData = {
    labels: salesReport?.dailySales?.map(day => new Date(day.date).toLocaleDateString()) || [],
    datasets: [
      {
        label: 'Daily Sales',
        data: salesReport?.dailySales?.map(day => day.totalSales || 0) || [],
        borderColor: colors.primary.blue,
        backgroundColor: colors.primary.blueLight,
        borderWidth: 3,
        tension: 0.4,
        pointBackgroundColor: colors.primary.blue,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
      },
      {
        label: 'Transactions',
        data: salesReport?.dailySales?.map(day => day.transactionCount || 0) || [],
        borderColor: colors.success.green,
        backgroundColor: colors.success.greenLight,
        borderWidth: 3,
        tension: 0.4,
        pointBackgroundColor: colors.success.green,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
        yAxisID: 'y1',
      },
    ],
  };

  const topProductsChartData = {
    labels: salesReport?.topProducts?.slice(0, 5).map(product => product.productName) || [],
    datasets: [
      {
        label: 'Revenue',
        data: salesReport?.topProducts?.slice(0, 5).map(product => product.totalRevenue || 0) || [],
        backgroundColor: colors.accent,
        borderColor: colors.accent.map(color => color.replace('0.8', '1')),
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const inventoryStatusData = {
    labels: ['In Stock', 'Low Stock', 'Expiring Soon'],
    datasets: [
      {
        data: [
          (inventoryReport?.totalProducts || 0) - (inventoryReport?.lowStockCount || 0) - (inventoryReport?.expiringCount || 0),
          inventoryReport?.lowStockCount || 0,
          inventoryReport?.expiringCount || 0,
        ],
        backgroundColor: [
          colors.success.green,
          colors.danger.red,
          colors.warning.yellow,
        ],
        borderColor: [
          colors.success.green,
          colors.danger.red,
          colors.warning.yellow,
        ],
        borderWidth: 3,
        hoverOffset: 15,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          padding: 20,
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      title: {
        display: true,
        text: 'Sales Analytics',
        padding: {
          top: 10,
          bottom: 20
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: colors.primary.blue,
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        callbacks: {
          label: function(context: any) {
            if (context.datasetIndex === 0) {
              return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
            }
            return `${context.dataset.label}: ${context.parsed.y}`;
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
          drawBorder: false
        }
      },
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
          drawBorder: false
        },
        ticks: {
          callback: function(value: any) {
            return formatCurrency(value);
          }
        },
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        grid: {
          drawOnChartArea: false,
        }
      },
    },
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          padding: 20,
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      title: {
        display: true,
        text: 'Top Products by Revenue',
        padding: {
          top: 10,
          bottom: 20
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: colors.primary.blue,
        borderWidth: 1,
        cornerRadius: 8,
        callbacks: {
          label: function(context: any) {
            return `Revenue: ${formatCurrency(context.parsed.y)}`;
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        ticks: {
          maxRotation: 45
        }
      },
      y: {
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
          drawBorder: false
        },
        ticks: {
          callback: function(value: any) {
            return formatCurrency(value);
          }
        },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          padding: 20,
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      title: {
        display: true,
        text: 'Inventory Status',
        padding: {
          top: 10,
          bottom: 20
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: colors.primary.blue,
        borderWidth: 1,
        cornerRadius: 8,
        callbacks: {
          label: function(context: any) {
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
            const percentage = ((context.parsed / total) * 100).toFixed(1);
            return `${context.label}: ${context.parsed} (${percentage}%)`;
          }
        }
      }
    },
  };

  // Check if we have any meaningful data
  const hasSalesData = salesReport && salesReport.dailySales && salesReport.dailySales.length > 0;
  const hasInventoryData = inventoryReport && (inventoryReport.totalProducts > 0 || inventoryReport.lowStockCount > 0 || inventoryReport.expiringCount > 0);
  const hasTopProductsData = salesReport && salesReport.topProducts && salesReport.topProducts.length > 0;

  if (!hasSalesData && !hasInventoryData) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-8">
        <div className="text-center py-12">
          <div className="mx-auto h-24 w-24 text-gray-400 dark:text-gray-500 mb-6">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Analytics Data</h3>
          <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            Start making sales and managing inventory to see beautiful analytics charts and insights.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Sales Trend Chart */}
      {hasSalesData && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 lg:p-8">
          <div className="h-80 lg:h-96">
          <Line data={salesChartData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* Top Products and Inventory Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
      {/* Top Products Chart */}
      {hasTopProductsData && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 lg:p-8">
            <div className="h-80 lg:h-96">
          <Bar data={topProductsChartData} options={barOptions} />
            </div>
        </div>
      )}

      {/* Inventory Status Chart */}
      {hasInventoryData && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 lg:p-8">
            <div className="h-80 lg:h-96">
          <Doughnut data={inventoryStatusData} options={doughnutOptions} />
            </div>
          </div>
        )}
      </div>

      {/* Mobile-friendly single column layout for smaller screens */}
      <div className="block lg:hidden space-y-6">
        {hasTopProductsData && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="h-64">
              <Bar data={topProductsChartData} options={barOptions} />
              </div>
            </div>
          )}

          {hasInventoryData && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="h-64">
              <Doughnut data={inventoryStatusData} options={doughnutOptions} />
              </div>
            </div>
          )}
        </div>
    </div>
  );
};

export default AnalyticsCharts; 