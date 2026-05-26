
import React, { useState } from 'react';
import './FormulaireMembre.css';
import { db } from './firebase';
import { collection, addDoc } from 'firebase/firestore';

function FormulaireMembre() {
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    adresse: '',
    categorie: '',
    sexe: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'membres'), form);
      setSubmitted(true);
    } catch (error) {
      alert('Erreur lors de l\'inscription : ' + error.message);
    }
  };

  if (submitted) {
    return <div className="form-success">Inscription réussie ! Merci.</div>;
  }

  return (
    <form className="form-membre" onSubmit={handleSubmit}>      <div className="form-logo-wrapper">
        <img src="/LOGO RAMA.jpeg" alt="Logo Église EP RAMA" className="form-logo" />
      </div>      <h2>EGLISE DU PLEIN EVANGILE RAMA/KINSHASA</h2>
      <label>Nom
        <input type="text" name="nom" value={form.nom} onChange={handleChange} required />
      </label>
      <label>Prénom
        <input type="text" name="prenom" value={form.prenom} onChange={handleChange} required />
      </label>
      <label>Email
        <input type="email" name="email" value={form.email} onChange={handleChange} required />
      </label>
      <label>Téléphone
        <input type="tel" name="telephone" value={form.telephone} onChange={handleChange} required />
      </label>
      <label>Adresse
        <input type="text" name="adresse" value={form.adresse} onChange={handleChange} />
      </label>
      <label>Catégorie
        <select name="categorie" value={form.categorie} onChange={handleChange} required>
          <option value="">Sélectionner</option>
          <option value="Papa">Papa</option>
          <option value="Maman">Maman</option>
          <option value="Jeune">Jeune</option>
        </select>
      </label>
      <label>Sexe
        <select name="sexe" value={form.sexe} onChange={handleChange} required>
          <option value="">Sélectionner</option>
          <option value="Homme">Homme</option>
          <option value="Femme">Femme</option>
        </select>
      </label>
      <button type="submit">S'inscrire</button>
    </form>
  );
}

export default FormulaireMembre;
