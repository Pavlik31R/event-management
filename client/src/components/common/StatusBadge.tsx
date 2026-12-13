import Badge from './Badge';
import type { Role, TicketStatus } from '@/types';

const ticketStatus: Record<
  TicketStatus,
  { label: string; variant: 'warning' | 'success' | 'danger' }
> = {
  RESERVED: { label: 'Заброньовано', variant: 'warning' },
  PAID: { label: 'Оплачено', variant: 'success' },
  CANCELLED: { label: 'Скасовано', variant: 'danger' },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const { label, variant } = ticketStatus[status];
  return <Badge variant={variant}>{label}</Badge>;
}

const roleLabel: Record<Role, { label: string; variant: 'neutral' | 'primary' | 'warning' }> = {
  USER: { label: 'Користувач', variant: 'neutral' },
  MODERATOR: { label: 'Модератор', variant: 'primary' },
  ADMIN: { label: 'Адміністратор', variant: 'warning' },
};

export function RoleBadge({ role }: { role: Role }) {
  const { label, variant } = roleLabel[role];
  return <Badge variant={variant}>{label}</Badge>;
}
