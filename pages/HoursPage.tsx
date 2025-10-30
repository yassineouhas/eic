import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Link } from 'react-router-dom';
import Table from '../components/common/Table';
import Button from '../components/common/Button';
import Pagination from '../components/common/Pagination';
import Select from '../components/common/Select';
import { Edit, Trash2, Download, Calendar } from 'lucide-react';
import { exportHoursToCSV } from '../utils/helpers';
import { formatDate } from '../utils/helpers';
import Modal from '../components/common/Modal';
import { HoursEntry } from '../types';

const HOURS_PER_PAGE = 10;

const HoursPage: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { projects, subProjects, tasks, hoursEntries, users, currentUser } = state;

    const [filters, setFilters] = useState<{ projectId: string, employee: string }>({ projectId: '', employee: currentUser!.id });
    const [currentPage, setCurrentPage] = useState(1);

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deletingEntry, setDeletingEntry] = useState<HoursEntry | null>(null);

    const filteredEntries = useMemo(() => {
        return hoursEntries.filter(entry => {
            const projectMatch = !filters.projectId || entry.projectId === parseInt(filters.projectId);
            const employeeMatch = !filters.employee || entry.userId === filters.employee;
            return projectMatch && employeeMatch;
        });
    }, [hoursEntries, filters]);

    const paginatedEntries = useMemo(() => {
        const startIndex = (currentPage - 1) * HOURS_PER_PAGE;
        return filteredEntries.slice(startIndex, startIndex + HOURS_PER_PAGE);
    }, [filteredEntries, currentPage]);

    const totalPages = Math.ceil(filteredEntries.length / HOURS_PER_PAGE);

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setFilters({ ...filters, [e.target.name]: e.target.value });
        setCurrentPage(1);
    };
    
    const handleReset = () => {
        setFilters({ projectId: '', employee: currentUser!.id });
        setCurrentPage(1);
    };

    const openDeleteModal = (entry: HoursEntry) => {
        setDeletingEntry(entry);
        setIsDeleteModalOpen(true);
    };

    const closeDeleteModal = () => {
        setDeletingEntry(null);
        setIsDeleteModalOpen(false);
    };

    const handleDeleteConfirm = () => {
        if (!deletingEntry) return;
        dispatch({ type: 'DELETE_HOURS_ENTRY', payload: deletingEntry.id });
        closeDeleteModal();
    }
    
    // Note: Edit functionality would open a modal similar to other pages. For brevity, it's represented by the button.

    return (
        <div>
            <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
                <h1 className="text-3xl font-bold text-gray-800">Ventilation des heures</h1>
                <div className="flex items-center space-x-2">
                    <Button variant="secondary" onClick={() => exportHoursToCSV(filteredEntries, projects, subProjects, tasks)} className="flex items-center">
                        <Download size={16} className="mr-2" /> Exporter
                    </Button>
                    <Link to="/calendar">
                        <Button variant="cyan" className="flex items-center">
                            <Calendar size={16} className="mr-2" /> Calendrier
                        </Button>
                    </Link>
                </div>
            </div>

            <div className="bg-white p-4 rounded-md shadow-sm mb-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <Select label="Nom du projet" name="projectId" value={filters.projectId} onChange={handleFilterChange}>
                        <option value="">-- Sélectionner le projet --</option>
                        {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}</option>)}
                    </Select>
                    <Select label="Employé" name="employee" value={filters.employee} onChange={handleFilterChange}>
                        {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </Select>
                    <div className="flex space-x-2">
                        <Button onClick={() => setCurrentPage(1)}>Filtrer</Button>
                        <Button variant="secondary" onClick={handleReset}>Reset</Button>
                    </div>
                </div>
            </div>

            <Table headers={['Nom', 'Sous-projet', 'Tâche', 'Réaliser par', 'INDICE', 'Temps passé (H)', 'Description', 'Date', 'Action']}>
                {paginatedEntries.map(entry => {
                    const project = projects.find(p => p.id === entry.projectId);
                    const subProject = subProjects.find(sp => sp.id === entry.subProjectId);
                    const task = tasks.find(t => t.id === entry.taskId);
                    const user = users.find(u => u.id === entry.userId)
                    return (
                        <tr key={entry.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4">{project?.projectName}</td>
                            <td className="px-6 py-4">{subProject?.name}</td>
                            <td className="px-6 py-4">{task?.name}</td>
                            <td className="px-6 py-4">{user?.name}</td>
                            <td className="px-6 py-4 text-center font-bold">{entry.indice}</td>
                            <td className="px-6 py-4 text-center">{entry.hoursSpent}</td>
                            <td className="px-6 py-4 max-w-xs truncate">{entry.description}</td>
                            <td className="px-6 py-4 whitespace-nowrap">{formatDate(entry.date)}</td>
                            <td className="px-6 py-4 space-x-2">
                                <Button variant="warning" className="px-2 py-1 text-xs"><Edit size={16}/></Button>
                                <Button variant="danger" onClick={() => openDeleteModal(entry)} className="px-2 py-1 text-xs"><Trash2 size={16}/></Button>
                            </td>
                        </tr>
                    );
                })}
            </Table>
            
            {totalPages > 1 && <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />}
            
            <Modal isOpen={isDeleteModalOpen} onClose={closeDeleteModal} title="Confirmer la suppression">
                <p>Êtes-vous sûr de vouloir supprimer cette entrée d'heures ? Cette action est irréversible.</p>
                <div className="flex justify-end space-x-3 pt-4 mt-4 border-t">
                    <Button type="button" variant="secondary" onClick={closeDeleteModal}>Annuler</Button>
                    <Button variant="danger" onClick={handleDeleteConfirm}>Supprimer</Button>
                </div>
            </Modal>
        </div>
    );
};

export default HoursPage;