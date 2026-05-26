import React, { useState, useEffect } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import { useNavigate } from 'react-router-dom';
import './Login.css';

function Setup() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState({ nom: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // Vérifie si un admin existe déjà
  useEffect(() => {
    const check = async () => {
      try {
        const snap = await getDocs(collection(db, 'admins'));
        if (!snap.empty) {
          // Déjà un admin → bloquer l'accès
          navigate('/login', { replace: true });
        }
      } catch {
        // Firebase pas encore configuré, on laisse passer
      } finally {
        setChecking(false);
      }
    };
    check();
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    if (form.password.length < 6) {
      setError('Mot de passe trop court (min. 6 caractères).');
      return;
    }
    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, form.email, form.password);
      await addDoc(collection(db, 'admins'), {
        nom: form.nom,
        email: form.email,
        role: 'super-admin',
        createdAt: serverTimestamp(),
        createdBy: 'setup',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      switch (err.code) {
        case 'auth/email-already-in-use':
          setError('Cet email est déjà utilisé.');
          break;
        case 'auth/invalid-email':
          setError('Email invalide.');
          break;
        case 'auth/configuration-not-found':
        case 'auth/api-key-not-valid':
          setError('Firebase non configuré. Renseignez vos clés dans src/firebase.js.');
          break;
        default:
          setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="login-page">
        <div style={{ color: 'white', fontSize: '0.9rem' }}>Vérification...</div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo-wrapper">
          <img src="/LOGO RAMA.jpeg" alt="Logo" className="login-logo" />
        </div>
        <h1 className="login-title">Configuration initiale</h1>
        <p className="login-subtitle">Création du compte Super Admin</p>

        <div style={{
          background: '#fef9c3', border: '1.5px solid #fde047',
          borderRadius: '8px', padding: '10px 14px',
          fontSize: '0.8rem', color: '#854d0e', marginBottom: '16px',
          fontFamily: 'Segoe UI, sans-serif', textAlign: 'left'
        }}>
          ⚠️ Cette page est <strong>accessible une seule fois</strong>. Elle sera bloquée dès qu'un admin existe.
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && <div className="login-error">⚠️ {error}</div>}

          <div className="login-field">
            <label htmlFor="nom">Votre nom complet</label>
            <input id="nom" type="text" placeholder="Ex : Pasteur Jean"
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              required autoFocus />
          </div>

          <div className="login-field">
            <label htmlFor="setup-email">Email admin</label>
            <input id="setup-email" type="email" placeholder="vous@email.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required autoComplete="email" />
          </div>

          <div className="login-field">
            <label htmlFor="setup-pw">Mot de passe</label>
            <div style={{ position: 'relative', display: 'flex' }}>
              <input id="setup-pw"
                type={showPw ? 'text' : 'password'}
                placeholder="Minimum 6 caractères"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                style={{ paddingRight: '42px', width: '100%' }}
                autoComplete="new-password" />
              <button type="button"
                onClick={() => setShowPw(!showPw)}
                style={{
                  position: 'absolute', right: '10px', top: '50%',
                  transform: 'translateY(-50%)', background: 'none',
                  border: 'none', cursor: 'pointer', fontSize: '1rem'
                }}>
                {showPw ? '🙈' : '👁️'}
              </button>
            </div>
            {form.password && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                <div style={{
                  height: '4px', flex: 1, borderRadius: '2px',
                  background: form.password.length < 6 ? '#ef4444'
                    : form.password.length < 10 ? '#f59e0b' : '#22c55e',
                  transition: 'background 0.3s'
                }}></div>
                <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                  {form.password.length < 6 ? 'Trop court' : form.password.length < 10 ? 'Moyen' : 'Fort'}
                </span>
              </div>
            )}
          </div>

          <div className="login-field">
            <label htmlFor="setup-confirm">Confirmer le mot de passe</label>
            <input id="setup-confirm"
              type={showPw ? 'text' : 'password'}
              placeholder="Répéter"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              required autoComplete="new-password" />
            {form.confirm && form.password !== form.confirm && (
              <span style={{ fontSize: '0.78rem', color: '#ef4444', marginTop: '3px' }}>
                ❌ Ne correspond pas
              </span>
            )}
          </div>

          <button type="submit" className="login-btn"
            disabled={loading || form.password !== form.confirm || form.password.length < 6}>
            {loading
              ? <span className="login-spinner"></span>
              : '🚀 Créer mon compte et accéder au dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Setup;
