import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Navigate } from 'react-router-dom';
import { auth } from './firebase';

function PrivateRoute({ children }) {
  const [user, setUser] = useState(undefined); // undefined = chargement en cours

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Chargement en cours — attendre la vérification Firebase
  if (user === undefined) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1a1a2e, #0f3460)',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{
          width: '44px', height: '44px',
          border: '4px solid rgba(255,255,255,0.2)',
          borderTop: '4px solid white',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }}></div>
        <p style={{ color: 'rgba(255,255,255,0.7)', fontFamily: 'Segoe UI, sans-serif', fontSize: '0.9rem' }}>
          Vérification...
        </p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Non connecté → redirection vers /login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Connecté → afficher le contenu protégé
  return children;
}

export default PrivateRoute;
