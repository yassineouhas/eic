import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { useAppContext } from '../hooks/useAppContext';

const LoginPage: React.FC = () => {
  const { dispatch } = useAppContext();
  const navigate = useNavigate();

  const [isLoginView, setIsLoginView] = useState(true);

  // Login states
  const [loginEmail, setLoginEmail] = useState('admin@eic.com');
  const [loginPassword, setLoginPassword] = useState('password');
  const [loginError, setLoginError] = useState('');

  // Signup states
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupError, setSignupError] = useState('');
  const [signupSuccess, setSignupSuccess] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('http://localhost:3001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      if (res.status === 403) {
        setLoginError("Votre compte n'est pas actif. Veuillez contacter un administrateur.");
        return;
      }
      if (!res.ok) {
        setLoginError('Email ou mot de passe incorrect.');
        return;
      }
      const user = await res.json();
      dispatch({ type: 'LOGIN_SUCCESS', payload: user });
      navigate('/dashboard');
    } catch (err) {
      setLoginError('Connexion impossible. Vérifiez le serveur.');
    }
  };
  
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    setSignupSuccess('');
    if (signupPassword.length < 6) {
      setSignupError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    try {
      const res = await fetch('http://localhost:3001/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: signupName, email: signupEmail, password: signupPassword, role: 'user' })
      });
      if (res.status === 409) {
        setSignupError('Cet email est déjà utilisé.');
        return;
      }
      if (!res.ok) {
        setSignupError('Création de compte impossible.');
        return;
      }
      const created = await res.json();
      dispatch({ type: 'ADD_USER', payload: created });
      setSignupSuccess("Compte créé avec succès ! Il est en attente d'approbation par un administrateur.");
      setSignupName('');
      setSignupEmail('');
      setSignupPassword('');
      setTimeout(() => {
        setIsLoginView(true);
        setSignupSuccess('');
      }, 2000);
    } catch (err) {
      setSignupError('Serveur indisponible.');
    }
  };

  const handleForgotPassword = (e: React.MouseEvent) => {
    e.preventDefault();
    alert('Fonctionnalité à venir.');
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-lg">
        {isLoginView ? (
          <>
            <h1 className="text-3xl font-bold text-center text-primary-blue mb-2">EIC</h1>
            <h2 className="text-xl font-semibold text-center text-gray-700 mb-6">Connexion</h2>
            <form onSubmit={handleLoginSubmit} className="space-y-6">
              <Input label="Email" id="email" name="email" type="email" autoComplete="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required />
              <Input label="Mot de passe" id="password" name="password" type="password" autoComplete="current-password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required />
              {loginError && <p className="text-sm text-red-500 text-center">{loginError}</p>}
              <Button type="submit" className="w-full">Se connecter</Button>
            </form>
            <div className="mt-4 text-sm text-center">
              <a href="#" onClick={handleForgotPassword} className="font-medium text-primary-blue hover:underline">Mot de passe oublié ?</a>
            </div>
            <div className="mt-4 text-center text-sm">
              <p className="text-gray-600">Pas encore de compte ?{' '}
                <button onClick={() => setIsLoginView(false)} className="font-medium text-primary-blue hover:underline">Créer un compte</button>
              </p>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold text-center text-primary-blue mb-2">EIC</h1>
            <h2 className="text-xl font-semibold text-center text-gray-700 mb-6">Créer un compte</h2>
            <form onSubmit={handleSignupSubmit} className="space-y-6">
              <Input label="Nom complet" id="signup-name" type="text" value={signupName} onChange={(e) => setSignupName(e.target.value)} required />
              <Input label="Email" id="signup-email" type="email" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} required />
              <Input label="Mot de passe" id="signup-password" type="password" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} required />
              {signupError && <p className="text-sm text-red-500 text-center">{signupError}</p>}
              {signupSuccess && <p className="text-sm text-green-500 text-center">{signupSuccess}</p>}
              <Button type="submit" className="w-full">S'inscrire</Button>
            </form>
            <div className="mt-4 text-center text-sm">
              <p className="text-gray-600">Déjà un compte ?{' '}
                <button onClick={() => setIsLoginView(true)} className="font-medium text-primary-blue hover:underline">Se connecter</button>
              </p>
            </div>
          </>
        )}
        <div className="mt-6 p-4 border-t-2 border-gray-200 text-sm text-gray-600">
          <h3 className="font-semibold text-center mb-2">Comptes de test</h3>
          <div className="space-y-2">
            <p><strong>Admin:</strong> admin@eic.com / password</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

