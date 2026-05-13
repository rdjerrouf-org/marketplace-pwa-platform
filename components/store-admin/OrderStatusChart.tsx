'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'

interface OrderStatusChartProps {
  data: Array<{
    status: string
    count: number
    percentage: number
  }>
  locale?: string
}

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  processing: '#6366f1',
  out_for_delivery: '#8b5cf6',
  delivered: '#10b981',
  cancelled: '#ef4444'
}

const STATUS_LABELS: Record<string, { ar: string; fr: string }> = {
  pending: { ar: 'قيد الانتظار', fr: 'En attente' },
  confirmed: { ar: 'مؤكد', fr: 'Confirmé' },
  processing: { ar: 'قيد المعالجة', fr: 'En cours' },
  out_for_delivery: { ar: 'قيد التوصيل', fr: 'En livraison' },
  delivered: { ar: 'تم التوصيل', fr: 'Livré' },
  cancelled: { ar: 'ملغي', fr: 'Annulé' }
}

export default function OrderStatusChart({ data, locale = 'ar' }: OrderStatusChartProps) {
  const title = locale === 'ar' ? 'توزيع حالة الطلبات' : 'Order Status Distribution'

  const chartData = data.map(item => ({
    name: STATUS_LABELS[item.status]?.[locale === 'ar' ? 'ar' : 'fr'] || item.status,
    value: item.count,
    percentage: item.percentage
  }))

  const colors = data.map(item => STATUS_COLORS[item.status] || '#6b7280')

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
        <div className="text-center py-8 text-gray-500">
          <p>{locale === 'ar' ? 'لا توجد طلبات' : 'No orders'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={(props: any) => `${((props.percent ?? 0) * 100).toFixed(0)}%`}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={colors[index]} />
            ))}
          </Pie>
          <Tooltip
            formatter={((value: number) => [`${value} ${locale === 'ar' ? 'طلب' : 'orders'}`, '']) as any}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => value}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
