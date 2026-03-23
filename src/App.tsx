import React from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import AppRoutes from './AppRoutes';
import { Toaster } from 'react-hot-toast';

const App = () => {
  return (
    <>
      <ErrorBoundary>
        <AppRoutes />
      </ErrorBoundary>
      <Toaster />
    </>
  );
};

export default App;