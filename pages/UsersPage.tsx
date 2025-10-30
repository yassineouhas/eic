import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { User } from '../types';
import Table from '../components/common/Table';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Select from '../components/common/Select';
import { Edit, Users as UsersIcon } from 'lucide-react';

const UserStatusBadge: React.FC<{ status: User['status'] }> = ({ status }) => {
    const baseClasses = "px-2 inline-flex text-xs leading-5 font-semibold rounded-full";
    const statusClasses = {
        'active': 'bg-green-100 text-green-800',
        'pending': 'bg-yellow-100 text-yellow-800',
        'inactive': 'bg-red-100 text-red-800',
    };
    const statusText = {
        'active': 'Actif',
        'pending': 'En attente',
        'inactive': 'Inactif'
    };
    return <span className={`${baseClasses} ${statusClasses[status]}`}>{statusText[status]}</span>;
};


const UsersPage: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { users, currentUser } = state;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [formState, setFormState] = useState<{ role: User['role']; status: User['status'] }>({ role: 'user', status: 'pending' });

    if (currentUser?.role !== 'admin') {
        return (
            <div className="text-center p-8">
                <h1 className="text-2xl font-bold text-red-600">Accès non autorisé</h1>
                <p className="text-gray-600">Vous n'avez pas les droits pour accéder à cette page.</p>
            </div>
        );
    }

    const openModal = (user: User) => {
        setEditingUser(user);
        setFormState({ role: user.role, status: user.status });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        const activeAdmins = state.users.filter(u => u.role === 'admin' && u.status === 'active');
        if (editingUser.id === currentUser.id && activeAdmins.length <= 1 && (formState.role !== 'admin' || formState.status !== 'active')) {
            alert("Vous ne pouvez pas retirer le statut d'administrateur actif ou désactiver le dernier administrateur actif.");
            return;
        }

        const updatedUser = { ...editingUser, ...formState };
        dispatch({ type: 'UPDATE_USER', payload: updatedUser });

        // If admin changes their own status to inactive, log them out
        if (currentUser.id === updatedUser.id) {
            if (updatedUser.status !== 'active') {
                dispatch({ type: 'LOGOUT' });
            } else {
                // If they change their role but remain active, update their session
                dispatch({ type: 'LOGIN_SUCCESS', payload: updatedUser });
            }
        }
        
        closeModal();
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800 flex items-center">
                    <UsersIcon size={28} className="mr-3" />
                    Gestion des Utilisateurs
                </h1>
            </div>

            <Table headers={['Nom', 'Email', 'Rôle', 'Statut', 'Actions']}>
                {users.map((user) => {
                    const isLastActiveAdmin = state.users.filter(u => u.role === 'admin' && u.status === 'active').length <= 1;
                    return (
                        <tr key={user.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${user.role === 'admin' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                                    {user.role === 'admin' ? 'Administrateur' : 'Utilisateur'}
                                </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                <UserStatusBadge status={user.status} />
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <Button 
                                    variant="warning" 
                                    onClick={() => openModal(user)} 
                                    className="px-2 py-1 text-xs" 
                                    disabled={currentUser.id === user.id && isLastActiveAdmin}
                                    title={currentUser.id === user.id && isLastActiveAdmin ? "Le dernier administrateur actif ne peut pas être modifié." : "Modifier l'utilisateur"}
                                >
                                    <Edit size={16} />
                                </Button>
                            </td>
                        </tr>
                    );
                })}
            </Table>
            
            <Modal isOpen={isModalOpen} onClose={closeModal} title={`Éditer ${editingUser?.name}`}>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <p>Modifier le rôle et le statut pour <strong>{editingUser?.email}</strong>.</p>
                    <Select label="Rôle" name="role" value={formState.role} onChange={(e) => setFormState(prev => ({ ...prev, role: e.target.value as User['role'] }))}>
                        <option value="user">Utilisateur</option>
                        <option value="admin">Administrateur</option>
                    </Select>
                     <Select label="Statut" name="status" value={formState.status} onChange={(e) => setFormState(prev => ({ ...prev, status: e.target.value as User['status'] }))}>
                        <option value="pending">En attente</option>
                        <option value="active">Actif</option>
                        <option value="inactive">Inactif</option>
                    </Select>
                    <div className="flex justify-end space-x-3 pt-4">
                        <Button type="button" variant="secondary" onClick={closeModal}>Annuler</Button>
                        <Button type="submit">Enregistrer</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default UsersPage;