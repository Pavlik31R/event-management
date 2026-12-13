import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Toaster } from 'react-hot-toast';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { createQueryClient, persistOptions } from './queryClient';
import './index.css';

// Service worker: кешує оболонку застосунку (працює офлайн) і сам оновлюється при виході нової версії
registerSW({ immediate: true });

const queryClient = createQueryClient();
const persister = createSyncStoragePersister({
  storage: window.localStorage,
  key: 'rq-cache',
  throttleTime: 1000,
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions(persister)}>
      <Toaster
        position="top-right"
        toastOptions={{ style: { background: 'var(--toast-bg)', color: 'var(--toast-fg)' } }}
      />
      <App />
    </PersistQueryClientProvider>
  </StrictMode>
);
