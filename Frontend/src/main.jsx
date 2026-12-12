import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import App from './App.jsx';
import { AuthProvider } from './AuthContext.jsx';
import './styles.css';

// Outermost to innermost: Router (URLs) -> AuthProvider (who is logged in) -> App.
//
// Note: React.StrictMode is left out on purpose. In development it runs every
// effect twice, which doubles the API calls. The backend rate limit is small
// (10 requests per 2 minutes), so we avoid wasting requests.
ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
