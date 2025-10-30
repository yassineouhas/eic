import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, parseISO, formatISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Trash2, Edit } from 'lucide-react';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Select from '../components/common/Select';
import Input from '../components/common/Input';
import Textarea from '../components/common/Textarea';
import { HoursEntry, Task } from '../types';

const CalendarPage: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { projects, subProjects, tasks, hoursEntries, currentUser, leaves } = state;
    const [currentMonth, setCurrentMonth] = useState(new Date('2025-10-15'));
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [selectedEntry, setSelectedEntry] = useState<HoursEntry | null>(null);
    
    const [formState, setFormState] = useState<Partial<HoursEntry> & { createNewTask?: boolean, newTaskName?: string, newTaskIdentifier?: string, newTaskCodification?: string }>({});
    const [errors, setErrors] = useState<Record<string, string>>({});

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deletingEntryId, setDeletingEntryId] = useState<number | null>(null);

    const weekStartsOn = 1; // Monday

    const openModalForNew = (day: Date) => {
        setSelectedDate(day);
        setSelectedEntry(null);
        setFormState({ 
            date: day.toISOString(),
        });
        setErrors({});
        setIsModalOpen(true);
    };
    
    const openModalForEdit = (entry: HoursEntry, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent day click from firing
        setSelectedEntry(entry);
        setSelectedDate(null);
        setFormState(entry);
        setErrors({});
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedDate(null);
        setSelectedEntry(null);
        setFormState({});
    };

    const openDeleteModal = (entryId: number) => {
        setDeletingEntryId(entryId);
        // Close the main modal before opening the delete confirmation, for a cleaner flow
        if (isModalOpen) {
            closeModal();
        }
        setIsDeleteModalOpen(true);
    };

    const closeDeleteModal = () => {
        setDeletingEntryId(null);
        setIsDeleteModalOpen(false);
    };
    
    const handleDeleteConfirm = () => {
        if (!deletingEntryId) return;
        dispatch({ type: 'DELETE_HOURS_ENTRY', payload: deletingEntryId });
        closeDeleteModal();
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};
        if (!formState.projectId) newErrors.projectId = "Projet requis.";
        if (!formState.subProjectId) newErrors.subProjectId = "Sous-projet requis.";
        if (formState.createNewTask) {
            if (!formState.newTaskName) newErrors.newTaskName = "Nom de la nouvelle tâche requis.";
            if (!formState.newTaskIdentifier) newErrors.newTaskIdentifier = "Identifiant de la nouvelle tâche requis.";
            if (!formState.newTaskCodification) newErrors.newTaskCodification = "Codification de la nouvelle tâche requise.";
        } else {
            if (!formState.taskId) newErrors.taskId = "Tâche requise.";
        }
        if (!formState.indice) newErrors.indice = "Indice requis.";
        if (!formState.hoursSpent || formState.hoursSpent <= 0 || formState.hoursSpent > 24) {
            newErrors.hoursSpent = "Heures invalides (entre 0 et 24).";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateForm()) return;

        let taskId = formState.taskId;

        if (formState.createNewTask && !selectedEntry) {
            const newTask: Task = {
                id: Date.now(),
                name: formState.newTaskName!,
                identifier: formState.newTaskIdentifier!,
                codification: formState.newTaskCodification!,
                projectId: formState.projectId!,
                subProjectId: formState.subProjectId!,
                status: 'Bloquée',
                description: 'Créée depuis le calendrier'
            };
            dispatch({ type: 'ADD_TASK', payload: newTask });
            taskId = newTask.id;
        }

        if (selectedEntry) {
            const updatedEntry: HoursEntry = { ...selectedEntry, ...formState, taskId: taskId!, };
            dispatch({ type: 'UPDATE_HOURS_ENTRY', payload: updatedEntry });
        } else {
            const newEntry: HoursEntry = {
                id: Date.now(),
                projectId: formState.projectId!,
                subProjectId: formState.subProjectId!,
                taskId: taskId!,
                userId: currentUser!.id,
                indice: formState.indice!,
                hoursSpent: parseFloat(String(formState.hoursSpent)),
                description: formState.description || '',
                date: selectedDate!.toISOString(),
            };
            dispatch({ type: 'ADD_HOURS_ENTRY', payload: newEntry });
        }
        closeModal();
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
             const { checked } = e.target as HTMLInputElement;
             setFormState(prev => ({ ...prev, [name]: checked, taskId: undefined }));
        } else {
            setFormState(prev => ({...prev, [name]: (name === 'projectId' || name === 'subProjectId' || name ==='taskId') ? parseInt(value) : value }));
        }
    };

    const availableSubProjects = useMemo(() => formState.projectId ? subProjects.filter(sp => sp.projectId === formState.projectId) : [], [formState.projectId, subProjects]);
    const availableTasks = useMemo(() => formState.subProjectId ? tasks.filter(t => t.subProjectId === formState.subProjectId) : [], [formState.subProjectId, tasks]);
    const indices = ['A', 'B', 'C', 'D', 'E', 'F', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

    const renderHeader = () => (
        <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
                <Button variant="secondary" onClick={() => setCurrentMonth(new Date())}>Aujourd'hui</Button>
                <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 rounded-full hover:bg-gray-200"><ChevronLeft /></button>
                <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 rounded-full hover:bg-gray-200"><ChevronRight /></button>
                <h2 className="text-xl font-semibold capitalize">{format(currentMonth, 'MMMM yyyy', { locale: fr })}</h2>
            </div>
        </div>
    );
    
    const renderDays = () => {
        const days = [];
        const date = startOfWeek(startOfMonth(currentMonth), { weekStartsOn });
        for (let i = 0; i < 7; i++) {
            days.push(<div key={i} className="text-center font-semibold text-sm capitalize">{format(addDays(date, i), 'eee', { locale: fr })}.</div>);
        }
        return <div className="grid grid-cols-7">{days}</div>;
    };

    const renderCells = () => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart, { weekStartsOn });
        const endDate = endOfWeek(monthEnd, { weekStartsOn });
        
        const rows = [];
        let days = [];
        let day = startDate;

        while (day <= endDate) {
            for (let i = 0; i < 7; i++) {
                const cloneDay = day;
                const entriesForDay = hoursEntries.filter(entry => isSameDay(parseISO(entry.date), cloneDay) && entry.userId === currentUser.id);
                
                const leavesForDay = leaves
                    .filter(l => l.userId === currentUser.id && l.status === 'accepté')
                    .map(leave => {
                        const dayDetail = leave.days.find(d => isSameDay(parseISO(d.date), cloneDay));
                        return dayDetail ? { ...leave, dayDetail } : null;
                    })
                    .filter((item): item is NonNullable<typeof item> => item !== null);

                const isDayBlockedForNewEntries = leavesForDay.length > 0;

                days.push(
                    <div
                        key={day.toString()}
                        className={`border border-gray-200 p-2 flex flex-col h-32 transition-colors ${
                            !isSameMonth(day, monthStart) 
                                ? 'bg-gray-50 text-gray-400' 
                                : isDayBlockedForNewEntries 
                                    ? 'bg-orange-50 cursor-not-allowed' 
                                    : 'bg-white cursor-pointer hover:bg-blue-50'
                        }`}
                        onClick={() => !isDayBlockedForNewEntries && openModalForNew(cloneDay)}
                    >
                        <span className={`self-end text-sm font-medium ${isSameDay(day, new Date()) ? 'bg-primary-blue text-white rounded-full h-6 w-6 flex items-center justify-center' : ''}`}>
                            {format(day, 'd')}
                        </span>
                        <div className="flex-grow overflow-y-auto text-xs space-y-1">
                            {leavesForDay.map(leave => (
                                <div 
                                    key={`leave-${leave.id}`} 
                                    className="bg-orange-100 text-orange-800 p-1 rounded truncate"
                                    title={leave.userName}
                                >
                                    Congé {leave.dayDetail.type === 'Demi-journée' ? `(${leave.dayDetail.period})` : ''}
                                </div>
                            ))}
                            {entriesForDay.map(entry => {
                                const task = tasks.find(t => t.id === entry.taskId);
                                return (
                                    <div 
                                      key={entry.id} 
                                      className="group relative bg-green-100 text-green-800 p-1 rounded-md"
                                    >
                                      <div 
                                        className="truncate cursor-pointer"
                                        onClick={(e) => openModalForEdit(entry, e)}
                                      >
                                        {task?.name || 'Tâche'} ({entry.hoursSpent}h)
                                      </div>
                                      <div className="absolute top-0 right-0 z-10 flex items-center bg-green-200 rounded-bl-md opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button title="Éditer" onClick={(e) => openModalForEdit(entry, e)} className="p-0.5 text-gray-600 hover:text-blue-600">
                                          <Edit size={14} />
                                        </button>
                                        <button title="Supprimer" onClick={(e) => { e.stopPropagation(); openDeleteModal(entry.id); }} className="p-0.5 text-gray-600 hover:text-red-600">
                                          <Trash2 size={14} />
                                        </button>
                                      </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
                day = addDays(day, 1);
            }
            rows.push(<div className="grid grid-cols-7" key={day.toString()}>{days}</div>);
            days = [];
        }
        return <div>{rows}</div>;
    };

    const modalDate = selectedEntry ? parseISO(selectedEntry.date) : selectedDate;

    return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h1 className="text-3xl font-bold text-gray-800 mb-4">Calendrier de ventilation des heures</h1>
            {renderHeader()}
            {renderDays()}
            {renderCells()}
            
            <Modal isOpen={isModalOpen} onClose={closeModal} title={selectedEntry ? "Modifier l'entrée" : "Saisir des heures"}>
                <form onSubmit={handleSubmit} id="hours-entry-form" className="space-y-4">
                    <h3 className="font-bold text-lg border-b pb-2">Information de base</h3>
                    <div className="p-2 bg-gray-100 rounded-md">
                        <strong>Date:</strong> {modalDate ? format(modalDate, 'dd/MM/yyyy') : ''}
                    </div>
                    <Select label="Projet" name="projectId" value={formState.projectId || ''} onChange={handleFormChange} error={errors.projectId} required>
                        <option value="">Sélectionner le projet</option>
                        {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}</option>)}
                    </Select>
                    <Select label="Sous-projet" name="subProjectId" value={formState.subProjectId || ''} onChange={handleFormChange} error={errors.subProjectId} disabled={!formState.projectId} required>
                        <option value="">Sélectionner le sous-projet</option>
                        {availableSubProjects.map(sp => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
                    </Select>
                    
                    {!selectedEntry && (
                        <div className="flex items-center">
                            <input type="checkbox" name="createNewTask" id="createNewTask" checked={!!formState.createNewTask} onChange={handleFormChange} className="h-4 w-4 text-primary-blue border-gray-300 rounded focus:ring-primary-blue"/>
                            <label htmlFor="createNewTask" className="ml-2 text-sm text-gray-700">Créer une nouvelle Tâche</label>
                        </div>
                    )}

                    {formState.createNewTask && !selectedEntry ? (
                        <div className="p-4 border border-gray-200 rounded-md space-y-4">
                            <Input label="Nom de la Tâche" name="newTaskName" value={formState.newTaskName || ''} onChange={handleFormChange} error={errors.newTaskName} />
                            <Input label="Identifiant de la tâche" name="newTaskIdentifier" value={formState.newTaskIdentifier || ''} onChange={handleFormChange} error={errors.newTaskIdentifier} />
                            <Input label="Codification de la tâche" name="newTaskCodification" value={formState.newTaskCodification || ''} onChange={handleFormChange} error={errors.newTaskCodification} />
                        </div>
                    ) : (
                        <Select label="Tâche" name="taskId" value={formState.taskId || ''} onChange={handleFormChange} error={errors.taskId} disabled={!formState.subProjectId} required>
                            <option value="">Sélectionner la tâche</option>
                            {availableTasks.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </Select>
                    )}
                    
                    <h3 className="font-bold text-lg border-b pb-2 pt-4">Détails des heures</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Select label="INDICE" name="indice" value={formState.indice || ''} onChange={handleFormChange} error={errors.indice} required>
                            <option value="">--</option>
                            {indices.map(i => <option key={i} value={i}>{i}</option>)}
                        </Select>
                        <Input label="Temps passé (H)" name="hoursSpent" type="number" step="0.1" value={formState.hoursSpent || ''} onChange={handleFormChange} error={errors.hoursSpent} required />
                    </div>

                    <Textarea label="Description" name="description" value={formState.description || ''} onChange={handleFormChange} />
                </form>
                <div className="flex justify-between items-center pt-4 border-t mt-4">
                    <div>
                        {selectedEntry && (
                            <Button type="button" variant="danger" onClick={() => openDeleteModal(selectedEntry.id)} className="flex items-center">
                                <Trash2 size={16} className="mr-2" />
                                Supprimer
                            </Button>
                        )}
                    </div>
                    <div className="flex space-x-3">
                        <Button type="button" variant="secondary" onClick={closeModal}>Fermer</Button>
                        <Button type="submit" form="hours-entry-form">Enregistrer</Button>
                    </div>
                </div>
            </Modal>
            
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

export default CalendarPage;