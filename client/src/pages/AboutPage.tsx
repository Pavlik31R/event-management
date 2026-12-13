import { usePageTitle } from '@/hooks/usePageTitle';
import Badge from '@/components/common/Badge';
import Card from '@/components/common/Card';

const stack = ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS 4', 'React Router 8', 'Axios'];

export default function AboutPage() {
  usePageTitle('Про проєкт');
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold">Про проєкт</h1>
      <p className="text-gray-700 dark:text-gray-300">
        Клієнтська частина системи управління подіями. Вона працює з REST API та WebSocket-сервером,
        розробленими в лабораторних роботах 1–3: події, локації, теги, квитки, сповіщення.
      </p>

      <Card title="Технології">
        <ul className="flex flex-wrap gap-2">
          {stack.map((item) => (
            <li key={item}>
              <Badge variant="primary">{item}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Що далі">
        <p className="text-gray-700 dark:text-gray-300">
          У наступних роботах: автентифікація та керування станом, форми з валідацією, сторінки
          подій і квитків, оновлення в реальному часі через Socket.io.
        </p>
      </Card>
    </div>
  );
}
