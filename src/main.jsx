import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { ProgressProvider } from './store/ProgressContext.jsx';
import { ThemeProvider } from './ThemeContext.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import './styles.css';
import { ErrorBoundary, ErrorProvider } from './errors/ErrorSystem.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <ProgressProvider>
        <ThemeProvider>
          <ErrorProvider>
            <ErrorBoundary><App /></ErrorBoundary>
          </ErrorProvider>
        </ThemeProvider>
      </ProgressProvider>
    </AuthProvider>
  </React.StrictMode>,
);
