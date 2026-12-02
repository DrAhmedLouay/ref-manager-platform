import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      // Log error details to console for debugging
      console.error('ErrorBoundary caught error:', this.state.error);
      const errMsg = this.state.error?.message || 'Unknown error';
      const errStack = this.state.error?.stack || '';
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-2xl w-full max-w-2xl bg-white p-8 rounded-lg shadow-lg m-4">
            <h1 className="text-2xl font-bold text-gray-800 mb-4">حدث خطأ</h1>
            <p className="text-gray-600 mb-4">لم يتم تحميل التطبيق بنجاح</p>
            <div className="bg-red-50 p-4 rounded border border-red-200 mb-4" dir="auto">
              <p className="text-red-700 text-sm font-semibold mb-2">الخطأ:</p>
              <p className="text-red-900 text-sm break-words">{errMsg}</p>
              {errStack && <pre className="text-red-900 text-xs mt-2 whitespace-pre-wrap break-all">{errStack}</pre>}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)