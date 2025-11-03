import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { API } from '../utils/api';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { User as UserIcon } from 'lucide-react';

const ProfilePage: React.FC = () => {
    const { state } = useAppContext();
    const { currentUser } = state;

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    if (!currentUser) {
        return null; // Or a redirect
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (newPassword.length < 6) {
            setError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('Les nouveaux mots de passe ne correspondent pas.');
            return;
        }
        if (newPassword === currentPassword) {
            setError("Le nouveau mot de passe doit être différent de l\'ancien.");
            return;
        }

        try {
            const res = await fetch(`${API}/users/${currentUser.id}/change-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword, newPassword })
            });
            if (res.status === 401) {
                setError('Le mot de passe actuel est incorrect.');
                return;
            }
            if (!res.ok) {
                setError('La mise à jour du mot de passe a échoué.');
                return;
            }
            setSuccess('Mot de passe mis à jour avec succès !');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            setError('Serveur indisponible.');
        }
    };

    return (
        <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-6">Mon Profil</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* User Info Card */}
                <div className="md:col-span-1 bg-white p-6 rounded-lg shadow-md flex flex-col items-center text-center">
                    <div className="w-24 h-24 bg-primary-blue rounded-full flex items-center justify-center mb-4">
                        <UserIcon size={48} className="text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800">' + "${currentUser.name}" + '</h2>
                    <p className="text-gray-500">' + "${currentUser.email}" + '</p>
                    <span className={`mt-4 px-3 py-1 text-sm font-semibold rounded-full ${currentUser.role === 'admin' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                        {currentUser.role === 'admin' ? 'Administrateur' : 'Utilisateur'}
                    </span>
                </div>

                {/* Password Update Form */}
                <div className="md:col-span-2 bg-white p-8 rounded-lg shadow-md">
                    <h3 className="text-xl font-semibold text-gray-800 mb-6 border-b pb-4">Changer le mot de passe</h3>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <Input
                            label="Mot de passe actuel"
                            id="currentPassword"
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                        />
                        <Input
                            label="Nouveau mot de passe"
                            id="newPassword"
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                        />
                        <Input
                            label="Confirmer le nouveau mot de passe"
                            id="confirmPassword"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                        
                        {error && <p className="text-sm text-red-500 text-center bg-red-50 p-3 rounded-md">{error}</p>}
                        {success && <p className="text-sm text-green-600 text-center bg-green-50 p-3 rounded-md">{success}</p>}

                        <div className="flex justify-end">
                            <Button type="submit">Mettre à jour le mot de passe</Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
