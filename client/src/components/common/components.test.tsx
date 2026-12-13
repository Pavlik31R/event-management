import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Badge from './Badge';
import Button from './Button';
import Card from './Card';
import ErrorBoundary from './ErrorBoundary';
import Input from './Input';
import Loading from './Loading';

describe('Button', () => {
  it('викликає onClick і має type=button за замовчуванням', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Зберегти</Button>);
    const button = screen.getByRole('button', { name: 'Зберегти' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('у стані isLoading вимкнена й не реагує на клік', async () => {
    const onClick = vi.fn();
    render(
      <Button isLoading onClick={onClick}>
        Зберегти
      </Button>
    );
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Завантаження');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('застосовує варіанти', () => {
    render(<Button variant="danger">Видалити</Button>);
    expect(screen.getByRole('button')).toHaveClass('bg-red-600');
  });
});

describe('Input', () => {
  it('показує помилку та пов’язує її з полем через aria', () => {
    render(<Input id="email" error="Некоректний email" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Некоректний email');
  });

  it('приймає ref як звичайний проп (React 19)', () => {
    const ref = { current: null as HTMLInputElement | null };
    render(<Input ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });
});

describe('Card, Badge, Loading', () => {
  it('Card показує заголовок, вміст і футер', () => {
    render(
      <Card title="Заголовок" footer="Футер">
        Вміст
      </Card>
    );
    expect(screen.getByRole('heading', { name: 'Заголовок' })).toBeInTheDocument();
    expect(screen.getByText('Вміст')).toBeInTheDocument();
    expect(screen.getByText('Футер')).toBeInTheDocument();
  });

  it('Badge і Loading відображаються', () => {
    render(
      <>
        <Badge variant="success">OK</Badge>
        <Loading />
      </>
    );
    expect(screen.getByText('OK')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Завантаження');
  });
});

describe('ErrorBoundary', () => {
  it('показує запасний інтерфейс замість «білого екрана»', () => {
    const Broken = () => {
      throw new Error('boom');
    };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Щось пішло не так');
  });
});
