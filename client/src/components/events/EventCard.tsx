import type { ReactNode } from 'react';
import { Link } from 'react-router';
import Badge from '@/components/common/Badge';
import Card from '@/components/common/Card';
import type { Event } from '@/types';
import { formatDateTime, formatPrice, htmlToText, truncate } from '@/utils';

interface EventCardProps {
  event: Event;
  /** Якщо задано, назва стає посиланням на сторінку події */
  to?: string;
  actions?: ReactNode;
}

export default function EventCard({ event, to, actions }: EventCardProps) {
  const isFree = Number(event.price) === 0;

  return (
    <Card
      className="h-full"
      cover={
        event.imageUrl && (
          <img
            src={event.imageUrl}
            alt=""
            loading="lazy"
            className="aspect-video w-full object-cover"
          />
        )
      }
      title={
        to ? (
          <Link to={to} className="hover:text-primary-600 hover:underline">
            {event.title}
          </Link>
        ) : (
          event.title
        )
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className="text-gray-600 dark:text-gray-400">
            {event.location.name}, {event.location.city}
          </span>
          <Badge variant={isFree ? 'success' : 'primary'}>
            {isFree ? 'Безкоштовно' : formatPrice(event.price)}
          </Badge>
        </div>
      }
    >
      <time
        dateTime={event.startsAt}
        className="mb-2 block text-sm text-primary-600 dark:text-primary-400"
      >
        {formatDateTime(event.startsAt)}
      </time>
      {event.description && (
        <p className="mb-3 text-gray-600 dark:text-gray-400">
          {truncate(htmlToText(event.description), 120)}
        </p>
      )}
      {event.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {event.tags.map((tag) => (
            <li key={tag.id}>
              <Badge>#{tag.name}</Badge>
            </li>
          ))}
        </ul>
      )}
      {actions && <div className="mt-4 flex gap-2">{actions}</div>}
    </Card>
  );
}
