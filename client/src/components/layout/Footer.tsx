import { APP_NAME, CONTACT } from '@/constants';

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-gray-50 py-6 text-sm text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
      <div className="container mx-auto flex flex-col items-center justify-between gap-3 px-4 sm:flex-row">
        <p>
          © {new Date().getFullYear()} {APP_NAME}
        </p>
        <address className="flex flex-col items-center gap-1 not-italic sm:flex-row sm:gap-4">
          <a href={`mailto:${CONTACT.email}`} className="hover:text-primary-600">
            {CONTACT.email}
          </a>
          <span>{CONTACT.phone}</span>
          <span>{CONTACT.address}</span>
        </address>
      </div>
    </footer>
  );
}
