import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { OverviewPage } from './components/OverviewPage';
import { ProductsPage } from './components/ProductsPage';
import { TransactionsPage } from './components/TransactionsPage';
import { CustomersPage } from './components/CustomersPage';
import { ReportsPage } from './components/ReportsPage';
import { PosPage } from './components/PosPage';

const MainShell: React.FC = () => {
  const { activeModule } = useStore();

  if (activeModule === 'pos') {
    return <PosPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F8]">
      <Navbar />
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 lg:px-6 py-5">
        {activeModule === 'overview' && <OverviewPage />}
        {activeModule === 'products' && <ProductsPage />}
        {activeModule === 'transactions' && <TransactionsPage />}
        {activeModule === 'customers' && <CustomersPage />}
        {activeModule === 'reports' && <ReportsPage />}
      </main>
    </div>
  );
};

export function App() {
  return (
    <StoreProvider>
      <MainShell />
    </StoreProvider>
  );
}

export default App;
