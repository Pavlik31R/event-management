import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { StatsOverview, TicketStatus } from '@/types';
import { fillMonths, formatMonth, truncate } from '@/utils';

const STATUS: Record<TicketStatus, { label: string; color: string }> = {
  RESERVED: { label: 'Заброньовано', color: '#f59e0b' },
  PAID: { label: 'Оплачено', color: '#16a34a' },
  CANCELLED: { label: 'Скасовано', color: '#dc2626' },
};

/**
 * Діаграма з текстовою альтернативою: графік (canvas/SVG) недоступний скрінрідерам, тому ті самі дані
 * дублюються візуально прихованою таблицею.
 */
function ChartCard({
  title,
  rows,
  children,
}: {
  title: string;
  rows: [string, number][];
  children: ReactNode;
}) {
  return (
    <figure className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <figcaption className="mb-4 text-lg font-semibold">{title}</figcaption>
      <div className="h-64 text-gray-600 dark:text-gray-300">{children}</div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

const tooltipStyle = {
  backgroundColor: 'var(--toast-bg)',
  color: 'var(--toast-fg)',
  border: '1px solid #9ca3af55',
  borderRadius: 8,
};

/** Три діаграми за даними статистики. Завантажується лише на вкладці «Графіки» (окремий chunk) */
export default function StatsCharts({ stats }: { stats: StatsOverview }) {
  const top = stats.topEvents.map((e) => ({ name: truncate(e.title, 18), sold: e.sold }));
  const byStatus = stats.ticketsByStatus.map((r) => ({ ...r, name: STATUS[r.status].label }));
  const byMonth = fillMonths(stats.eventsByMonth).map((r) => ({
    name: formatMonth(r.month),
    count: r.count,
  }));

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <ChartCard
        title="Найпопулярніші події (продано квитків)"
        rows={top.map((r) => [r.name, r.sold])}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={top}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} />
            <XAxis dataKey="name" tick={{ fill: 'currentColor', fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fill: 'currentColor', fontSize: 12 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="sold" name="Квитків" fill="#2563eb" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Квитки за статусом" rows={byStatus.map((r) => [r.name, r.count])}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={byStatus}
              dataKey="count"
              nameKey="name"
              innerRadius={50}
              outerRadius={85}
              paddingAngle={2}
            >
              {byStatus.map((row) => (
                <Cell key={row.status} fill={STATUS[row.status].color} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="xl:col-span-2">
        <ChartCard title="Події за місяцями" rows={byMonth.map((r) => [r.name, r.count])}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={byMonth}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} />
              <XAxis dataKey="name" tick={{ fill: 'currentColor', fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: 'currentColor', fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line
                type="monotone"
                dataKey="count"
                name="Подій"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
