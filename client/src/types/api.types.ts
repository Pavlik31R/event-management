// Типи відповідей серверної частини (лабораторні роботи 1-3)

export type Role = 'USER' | 'MODERATOR' | 'ADMIN';
export type TicketStatus = 'RESERVED' | 'PAID' | 'CANCELLED';
export type NotificationType = 'INFO' | 'EVENT_UPDATED' | 'EVENT_CANCELLED' | 'TICKET' | 'SYSTEM';
export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  avatar: string | null;
  createdAt: string;
}

export interface Location {
  id: number;
  name: string;
  address: string;
  city: string;
  capacity: number;
}

export interface Tag {
  id: number;
  name: string;
}

export interface Event {
  id: number;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  /** Prisma Decimal серіалізується в JSON як рядок, наприклад "100" */
  price: string;
  imageUrl: string | null;
  organizerId: number;
  locationId: number;
  organizer: Pick<User, 'id' | 'name'>;
  location: Location;
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
}

export interface Ticket {
  id: number;
  status: TicketStatus;
  eventId: number;
  userId: number;
  createdAt: string;
}

export interface AppNotification {
  id: number;
  userId: number;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  body: string;
  /** Додаткові дані, наприклад { eventId } для переходу до події */
  data: { eventId?: number; ticketId?: number } | null;
  readAt: string | null;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

/** Відповідь зі списком: { data, pagination } */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}

/** Відповідь з одним записом: { data } */
export interface ItemResponse<T> {
  data: T;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

/** Формат помилки сервера: { error, details? } */
export interface ApiError {
  error: string;
  details?: ValidationIssue[];
}

export interface ListParams {
  page?: number;
  limit?: number;
  q?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface EventListParams extends ListParams {
  /** Початок події не раніше (ISO-рядок) */
  from?: string;
  to?: string;
  tag?: string;
  locationId?: number;
  minPrice?: number;
  maxPrice?: number;
}

// ---- Додано в лабораторній роботі 5 ----

export interface AuthResponse {
  message: string;
  user: User;
  tokens: AuthTokens;
}

export interface TicketWithRelations extends Ticket {
  event: Pick<Event, 'id' | 'title' | 'startsAt'>;
  user: Pick<User, 'id' | 'name' | 'email'>;
}

export interface Availability {
  eventId: number;
  taken: number;
  capacity: number;
  available: number;
}

export interface StatsOverview {
  totals: { events: number; upcoming: number; users: number; tickets: number };
  topEvents: { id: number; title: string; sold: number; revenue: number }[];
  ticketsByStatus: { status: TicketStatus; count: number }[];
  /** Події за місяцями у форматі YYYY-MM (місяці без подій відсутні) */
  eventsByMonth: { month: string; count: number }[];
}

/** Файл, завантажений на сервер (POST /files/upload) */
export interface UploadedFile {
  id: number;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
}

/** Обгортка realtime-події сервера: id — порядковий номер у журналі (для відновлення після розриву) */
export interface RealtimeEnvelope<T = unknown> {
  id: number | null;
  name: string;
  rooms: string[];
  payload: T;
  ts: string;
}

// Дані форм, які надсилаються на сервер
export interface EventPayload {
  title: string;
  /** HTML з розширеного редактора (на сервері зберігається як рядок до 5000 символів) */
  description?: string | null;
  imageUrl?: string | null;
  startsAt: string;
  endsAt: string;
  price?: number;
  locationId: number;
  tagIds?: number[];
}
export interface LocationPayload {
  name: string;
  address: string;
  city: string;
  capacity: number;
}
export interface TagPayload {
  name: string;
}
export interface UserPayload {
  name: string;
  email: string;
  password?: string;
  role?: Role;
}
export interface TicketPayload {
  eventId: number;
}

// Параметри списків
export interface NotificationListParams extends ListParams {
  unread?: 'true' | 'false';
  type?: NotificationType;
  priority?: NotificationPriority;
}
export interface TicketListParams extends ListParams {
  eventId?: number;
  userId?: number;
  status?: TicketStatus;
}
export interface UserListParams extends ListParams {
  role?: Role;
}
export interface LocationListParams extends ListParams {
  city?: string;
}
