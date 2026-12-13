import type { ReactNode } from 'react';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';

export interface TabItem {
  key: string;
  label: string;
  content: ReactNode;
}

interface TabsProps {
  tabs: TabItem[];
  /** Ключ активної вкладки (керований режим). Без нього компонент керує станом сам */
  selectedKey?: string;
  onChange?: (key: string) => void;
}

/**
 * Таби на Headless UI: стрілки ← → перемикають вкладки, Home/End — на першу/останню, ARIA-ролі
 * (tablist, tab, tabpanel) виставляються автоматично. Вміст неактивних вкладок не монтується,
 * тому важкі компоненти (графіки) створюються лише тоді, коли вкладку відкрито.
 */
export default function Tabs({ tabs, selectedKey, onChange }: TabsProps) {
  const selectedIndex =
    selectedKey === undefined
      ? undefined
      : Math.max(
          tabs.findIndex((t) => t.key === selectedKey),
          0
        );

  return (
    <TabGroup
      {...(selectedIndex !== undefined && { selectedIndex })}
      onChange={(index) => {
        const tab = tabs[index];
        if (tab) onChange?.(tab.key);
      }}
    >
      <TabList className="mb-6 flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-800">
        {tabs.map((tab) => (
          <Tab
            key={tab.key}
            className="-mb-px whitespace-nowrap border-b-2 border-transparent px-4 py-2 text-sm font-medium text-gray-600 outline-none hover:text-primary-600 data-focus:ring-2 data-focus:ring-primary-500 data-selected:border-primary-600 data-selected:text-primary-700 dark:text-gray-400 dark:data-selected:text-primary-300"
          >
            {tab.label}
          </Tab>
        ))}
      </TabList>
      <TabPanels>
        {tabs.map((tab) => (
          <TabPanel key={tab.key}>{tab.content}</TabPanel>
        ))}
      </TabPanels>
    </TabGroup>
  );
}
