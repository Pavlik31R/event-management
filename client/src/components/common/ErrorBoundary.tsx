import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

// Error Boundary досі реалізується лише класовим компонентом
export default class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Помилка відтворення:', error, info.componentStack);
  }

  override render() {
    if (!this.state.hasError) return this.props.children;
    return (
      this.props.fallback ?? (
        <p role="alert" className="py-10 text-center text-red-600 dark:text-red-400">
          Щось пішло не так. Оновіть сторінку.
        </p>
      )
    );
  }
}
