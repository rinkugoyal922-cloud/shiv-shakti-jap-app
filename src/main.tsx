import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initPWAUpdater } from './utils/pwaUpdater';

interface RootErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  RootErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): RootErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Shiv Shakti Jap runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#fdfaf5',
            color: '#2a180c',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '420px',
              width: '100%',
              background: '#ffffff',
              border: '1px solid #d9be9f',
              borderRadius: '20px',
              padding: '24px',
              textAlign: 'center',
              boxShadow: '0 8px 24px rgba(120, 62, 18, 0.12)',
            }}
          >
            <h1 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 8px' }}>
              शिव शक्ति जप (Shiv Shakti Jap)
            </h1>
            <p style={{ fontSize: '14px', color: '#6e523d', margin: '0 0 18px', lineHeight: 1.5 }}>
              स्क्रीन लोड करते समय एक अस्थायी त्रुटि आई। आपका जाप डेटा सुरक्षित है — कृपया पुनः लोड करें।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                backgroundColor: '#e66a2c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                padding: '10px 22px',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              पुनः लोड करें (Reload)
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  );
}

// Initialize PWA Service Worker safely after mounting so it can never block rendering
window.setTimeout(() => {
  try {
    initPWAUpdater();
  } catch {
    // ignore
  }
}, 0);
