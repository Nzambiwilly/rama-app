import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { signOut, onAuthStateChanged, createUserWithEmailAndPassword } from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { db, auth, firebaseConfig } from './firebase';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

function Dashboard() {
  const navigate = useNavigate();

  // --- Utilisateur connecté ---
  const [currentUser, setCurrentUser] = useState(null);

  // --- Membres ---
  const [membres, setMembres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState('connecting');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategorie, setFilterCategorie] = useState('');
  const [filterSexe, setFilterSexe] = useState('');

  // --- Admins ---
  const [admins, setAdmins] = useState([]);
  const [adminForm, setAdminForm] = useState({ nom: '', email: '', password: '', confirm: '' });
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // --- Tabs ---
  const [activeTab, setActiveTab] = useState('membres');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => setCurrentUser(user));
    return () => unsub();
  }, []);

  useEffect(() => {
    fetchMembres();
    fetchAdmins();
    // eslint-disable-next-line
  }, []);

  const fetchMembres = async () => {
    setLoading(true);
    setDbStatus('connecting');
    try {
      const q = query(collection(db, 'membres'), orderBy('nom'));
      const snapshot = await getDocs(q);
      setMembres(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      setDbStatus('connected');
    } catch {
      setDbStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAdmins = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'admins'));
      setAdmins(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    } catch {
      // silencieux
    }
  };

  // --- Statistiques ---

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminSuccess('');
    if (adminForm.password !== adminForm.confirm) {
      setAdminError('Les mots de passe ne correspondent pas.');
      return;
    }
    if (adminForm.password.length < 6) {
      setAdminError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setAdminLoading(true);
    let secondaryApp = null;
    try {
      secondaryApp = initializeApp(firebaseConfig, `admin-create-${Date.now()}`);
      const secondaryAuth = getAuth(secondaryApp);
      await createUserWithEmailAndPassword(secondaryAuth, adminForm.email, adminForm.password);
      await signOut(secondaryAuth);
      await addDoc(collection(db, 'admins'), {
        nom: adminForm.nom,
        email: adminForm.email,
        createdAt: serverTimestamp(),
        createdBy: currentUser?.email || 'inconnu',
      });
      setAdminSuccess(`Compte admin créé pour ${adminForm.email}`);
      setAdminForm({ nom: '', email: '', password: '', confirm: '' });
      fetchAdmins();
    } catch (err) {
      switch (err.code) {
        case 'auth/email-already-in-use':
          setAdminError('Cet email est déjà utilisé.');
          break;
        case 'auth/invalid-email':
          setAdminError('Email invalide.');
          break;
        default:
          setAdminError('Erreur : ' + err.message);
      }
    } finally {
      if (secondaryApp) await deleteApp(secondaryApp).catch(() => {});
      setAdminLoading(false);
    }
  };

  // --- Statistiques ---
  const total = membres.length;
  const totalHommes = membres.filter((m) => m.sexe === 'Homme').length;
  const totalFemmes = membres.filter((m) => m.sexe === 'Femme').length;
  const totalPapas = membres.filter((m) => m.categorie === 'Papa').length;
  const totalMamans = membres.filter((m) => m.categorie === 'Maman').length;
  const totalJeunes = membres.filter((m) => m.categorie === 'Jeune').length;

  // --- Filtrage ---
  const membresFiltres = membres.filter((m) => {
    const matchSearch =
      searchTerm === '' ||
      m.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.telephone?.includes(searchTerm);
    const matchCategorie = filterCategorie === '' || m.categorie === filterCategorie;
    const matchSexe = filterSexe === '' || m.sexe === filterSexe;
    return matchSearch && matchCategorie && matchSexe;
  });

  const initiales = currentUser?.email
    ? currentUser.email.slice(0, 2).toUpperCase()
    : '?';

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-left">
          <div className="dash-logo">✝</div>
          <div>
            <h1>Église EP RAMA / KINSHASA</h1>
            <p className="dash-subtitle">Panneau d'administration</p>
          </div>
        </div>
        <div className="dash-header-right">
          <div className={`db-status db-status--${dbStatus}`}>
            <span className="db-dot"></span>
            {dbStatus === 'connected' && 'Firebase connecté'}
            {dbStatus === 'connecting' && 'Connexion...'}
            {dbStatus === 'error' && 'Erreur Firebase'}
          </div>
          <button className="btn-refresh" onClick={fetchMembres} disabled={loading}>
            {loading ? '⏳' : '🔄'} Actualiser
          </button>
          <a href="/" className="btn-form">+ Nouveau membre</a>

          {/* Utilisateur connecté */}
          <div className="user-pill">
            <div className="user-avatar">{initiales}</div>
            <div className="user-info">
              <span className="user-label">Connecté</span>
              <span className="user-email">{currentUser?.email || '...'}</span>
            </div>
          </div>

          <button className="btn-logout" onClick={handleLogout}>🚪 Déconnexion</button>
        </div>
      </header>

      {/* Stats Cards */}
      <section className="stats-grid">
        <div className="stat-card stat-card--blue">
          <div className="stat-icon">👥</div>
          <div>
            <p className="stat-label">Total membres</p>
            <p className="stat-value">{total}</p>
          </div>
        </div>
        <div className="stat-card stat-card--indigo">
          <div className="stat-icon">🧑</div>
          <div>
            <p className="stat-label">Hommes</p>
            <p className="stat-value">{totalHommes}</p>
          </div>
        </div>
        <div className="stat-card stat-card--pink">
          <div className="stat-icon">👩</div>
          <div>
            <p className="stat-label">Femmes</p>
            <p className="stat-value">{totalFemmes}</p>
          </div>
        </div>
        <div className="stat-card stat-card--green">
          <div className="stat-icon">👨‍👩‍👧</div>
          <div>
            <p className="stat-label">Papas</p>
            <p className="stat-value">{totalPapas}</p>
          </div>
        </div>
        <div className="stat-card stat-card--orange">
          <div className="stat-icon">👩‍👧</div>
          <div>
            <p className="stat-label">Mamans</p>
            <p className="stat-value">{totalMamans}</p>
          </div>
        </div>
        <div className="stat-card stat-card--purple">
          <div className="stat-icon">🧑‍🤝‍🧑</div>
          <div>
            <p className="stat-label">Jeunes</p>
            <p className="stat-value">{totalJeunes}</p>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="dash-tabs">
        <button
          className={`tab-btn ${activeTab === 'membres' ? 'tab-btn--active' : ''}`}
          onClick={() => setActiveTab('membres')}
        >
          📋 Liste des membres
        </button>
        <button
          className={`tab-btn ${activeTab === 'bdd' ? 'tab-btn--active' : ''}`}
          onClick={() => setActiveTab('bdd')}
        >
          🗄️ Vérification BDD
        </button>
        <button
          className={`tab-btn ${activeTab === 'admins' ? 'tab-btn--active' : ''}`}
          onClick={() => setActiveTab('admins')}
        >
          🔐 Gestion des admins
        </button>
      </div>

      {/* Tab: Membres */}
      {activeTab === 'membres' && (
        <section className="dash-section">
          {/* Filtres */}
          <div className="filters-row">
            <input
              className="filter-input"
              type="text"
              placeholder="Rechercher par nom, prénom, email, tél..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              className="filter-select"
              value={filterCategorie}
              onChange={(e) => setFilterCategorie(e.target.value)}
            >
              <option value="">Toutes catégories</option>
              <option value="Papa">Papa</option>
              <option value="Maman">Maman</option>
              <option value="Jeune">Jeune</option>
            </select>
            <select
              className="filter-select"
              value={filterSexe}
              onChange={(e) => setFilterSexe(e.target.value)}
            >
              <option value="">Tous les sexes</option>
              <option value="Homme">Homme</option>
              <option value="Femme">Femme</option>
            </select>
            <span className="filter-count">{membresFiltres.length} résultat(s)</span>
          </div>

          {/* Table */}
          {loading ? (
            <div className="dash-loading">
              <div className="spinner"></div>
              <p>Chargement des données...</p>
            </div>
          ) : membresFiltres.length === 0 ? (
            <div className="dash-empty">Aucun membre trouvé.</div>
          ) : (
            <div className="table-wrapper">
              <table className="members-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Nom</th>
                    <th>Prénom</th>
                    <th>Email</th>
                    <th>Téléphone</th>
                    <th>Adresse</th>
                    <th>Catégorie</th>
                    <th>Sexe</th>
                  </tr>
                </thead>
                <tbody>
                  {membresFiltres.map((m, index) => (
                    <tr key={m.id}>
                      <td className="td-num">{index + 1}</td>
                      <td><strong>{m.nom}</strong></td>
                      <td>{m.prenom}</td>
                      <td className="td-email">{m.email}</td>
                      <td>{m.telephone}</td>
                      <td>{m.adresse || '—'}</td>
                      <td>
                        <span className={`badge badge--${m.categorie?.toLowerCase()}`}>
                          {m.categorie}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge--sexe-${m.sexe?.toLowerCase()}`}>
                          {m.sexe}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Tab: BDD */}
      {activeTab === 'bdd' && (
        <section className="dash-section">
          <h2 className="section-title">Vérification de la base de données Firebase</h2>
          <div className="bdd-grid">
            <div className="bdd-card">
              <h3>Statut de la connexion</h3>
              <div className={`bdd-status-badge bdd-status-badge--${dbStatus}`}>
                {dbStatus === 'connected' && '✅ Connecté à Firebase Firestore'}
                {dbStatus === 'connecting' && '⏳ Connexion en cours...'}
                {dbStatus === 'error' && '❌ Erreur de connexion'}
              </div>
            </div>

            <div className="bdd-card">
              <h3>Collection : membres</h3>
              <div className="bdd-info-list">
                <div className="bdd-info-row">
                  <span>Documents total</span>
                  <strong>{total}</strong>
                </div>
                <div className="bdd-info-row">
                  <span>Hommes</span>
                  <strong>{totalHommes}</strong>
                </div>
                <div className="bdd-info-row">
                  <span>Femmes</span>
                  <strong>{totalFemmes}</strong>
                </div>
                <div className="bdd-info-row">
                  <span>Papas</span>
                  <strong>{totalPapas}</strong>
                </div>
                <div className="bdd-info-row">
                  <span>Mamans</span>
                  <strong>{totalMamans}</strong>
                </div>
                <div className="bdd-info-row">
                  <span>Jeunes</span>
                  <strong>{totalJeunes}</strong>
                </div>
              </div>
            </div>

            <div className="bdd-card">
              <h3>Champs du document</h3>
              <div className="bdd-fields">
                {['nom', 'prenom', 'email', 'telephone', 'adresse', 'categorie', 'sexe'].map((f) => (
                  <span key={f} className="field-tag">{f}</span>
                ))}
              </div>
              {membres.length > 0 && (
                <p className="bdd-sample-note">
                  Dernier document ID : <code>{membres[membres.length - 1]?.id?.slice(0, 16)}...</code>
                </p>
              )}
            </div>

            <div className="bdd-card bdd-card--full">
              <h3>Actions</h3>
              <div className="bdd-actions">
                <button className="btn-action btn-action--primary" onClick={fetchMembres} disabled={loading}>
                  🔄 Rafraîchir les données
                </button>
                <a href="/" className="btn-action btn-action--secondary">
                  ➕ Ajouter un membre
                </a>
              </div>
              {dbStatus === 'error' && (
                <div className="bdd-error-hint">
                  <strong>Conseil :</strong> Vérifiez vos clés Firebase dans <code>src/firebase.js</code> et les règles Firestore dans la console Firebase.
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Tab: Admins */}
      {activeTab === 'admins' && (
        <section className="dash-section">
          <h2 className="section-title">Gestion des administrateurs</h2>
          <div className="admins-layout">

            {/* Formulaire création admin */}
            <div className="admin-form-card">
              <h3>➕ Créer un compte admin</h3>
              <form onSubmit={handleCreateAdmin} className="admin-form">
                {adminError && <div className="admin-alert admin-alert--error">⚠️ {adminError}</div>}
                {adminSuccess && <div className="admin-alert admin-alert--success">✅ {adminSuccess}</div>}
                <div className="admin-field">
                  <label>Nom complet</label>
                  <input type="text" placeholder="Jean Dupont"
                    value={adminForm.nom}
                    onChange={(e) => setAdminForm({ ...adminForm, nom: e.target.value })} required />
                </div>
                <div className="admin-field">
                  <label>Email</label>
                  <input type="email" placeholder="admin@rama.cd"
                    value={adminForm.email}
                    onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} required />
                </div>
                <div className="admin-field">
                  <label>Mot de passe</label>
                  <div className="password-input-wrapper">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Minimum 6 caractères"
                      value={adminForm.password}
                      onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} required />
                    <button type="button" className="toggle-pw" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                  {adminForm.password && (
                    <div className="pw-strength">
                      <div className={`pw-bar ${
                        adminForm.password.length < 6 ? 'pw-bar--weak'
                        : adminForm.password.length < 10 ? 'pw-bar--medium'
                        : 'pw-bar--strong'
                      }`}></div>
                      <span>{adminForm.password.length < 6 ? 'Trop court' : adminForm.password.length < 10 ? 'Moyen' : 'Fort'}</span>
                    </div>
                  )}
                </div>
                <div className="admin-field">
                  <label>Confirmer le mot de passe</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Répéter le mot de passe"
                    value={adminForm.confirm}
                    onChange={(e) => setAdminForm({ ...adminForm, confirm: e.target.value })} required />
                  {adminForm.confirm && adminForm.password !== adminForm.confirm && (
                    <span className="pw-mismatch">❌ Ne correspond pas</span>
                  )}
                </div>
                <button type="submit" className="btn-create-admin" disabled={adminLoading}>
                  {adminLoading ? <span className="btn-spinner"></span> : '🔐 Créer le compte admin'}
                </button>
              </form>
            </div>

            {/* Liste des admins */}
            <div className="admin-list-card">
              <h3>👤 Comptes administrateurs ({admins.length})</h3>
              {admins.length === 0 ? (
                <div className="admin-empty">Aucun admin enregistré.</div>
              ) : (
                <div className="admin-list">
                  {admins.map((a) => (
                    <div key={a.id} className="admin-item">
                      <div className="admin-item-avatar">
                        {(a.nom || a.email).slice(0, 2).toUpperCase()}
                      </div>
                      <div className="admin-item-info">
                        <p className="admin-item-nom">{a.nom || '—'}</p>
                        <p className="admin-item-email">{a.email}</p>
                        {a.createdBy && <p className="admin-item-meta">Créé par : {a.createdBy}</p>}
                      </div>
                      {a.email === currentUser?.email && (
                        <span className="admin-badge-me">Vous</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <footer className="dash-footer">
        <p>© 2026 Église EP RAMA / KINSHASA — Administration • Connecté : {currentUser?.email}</p>
      </footer>
    </div>
  );
}

export default Dashboard;
