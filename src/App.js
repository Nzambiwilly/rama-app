
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './App.css';
import FormulaireMembre from './FormulaireMembre';
import Dashboard from './Dashboard';
import Login from './Login';
import PrivateRoute from './PrivateRoute';
import Setup from './Setup';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Page publique — formulaire membres */}
        <Route path="/" element={<FormulaireMembre />} />

        {/* Configuration initiale — premier admin */}
        <Route path="/setup" element={<Setup />} />

        {/* Page de connexion admin */}
        <Route path="/login" element={<Login />} />

        {/* Dashboard protégé — nécessite d'être connecté */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
