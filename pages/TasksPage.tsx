import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Task, TaskStatus, SubProject, Project, Indice } from '../types';
import Table from '../components/common/Table';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Textarea from '../components/common/Textarea';
import { Plus, Edit, Trash2, GitMerge, Clock, CheckCircle2, XCircle } from 'lucide-react';

const STATUS_OPTIONS: TaskStatus[] = ['En cours', 'Achevée', 'Bloquée'];

// FIX: The `title` prop is not supported by lucide-react icons. Wrap the icon in a `span` with a `title` attribute instead.
const TaskStatusIcon: React.FC<{ status: TaskStatus }> = ({ status }) => {
    switch (status) {
        case 'Achevée':
            return <span title="Achevée"><CheckCircle2 size={20} className="text-green-500" /></span>;
        case 'Bloquée':
            return <span title="Bloquée"><XCircle size={20} className="text-red-500" /></span>;
        case 'Fusionnée':
            return <span title="Fusionnée"><GitMerge size={20} className="text-gray-500" /></span>;
        case 'En cours':
        default:
            return <span title="En cours"><Clock size={20} className="text-yellow-500" /></span>;
    }
};

const getStatusSelectClasses = (status: TaskStatus) => {
    switch (status) {
        case 'Achevée':
            return 'bg-green-100 text-green-800 border-green-300';
        case 'Bloquée':
            return 'bg-red-100 text-red-800 border-red-300';
        case 'Fusionnée':
            return 'bg-gray-100 text-gray-800 border-gray-300 cursor-not-allowed';
        case 'En cours':
        default:
            return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    }
};


const TasksPage: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { projects, subProjects, tasks, hoursEntries } = state;

    const [filters, setFilters] = useState<{ projectId: string }>({ projectId: '' });
    
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [taskForm, setTaskForm] = useState<Partial<Task>>({});
    const [taskErrors, setTaskErrors] = useState<Record<string, string>>({});
    
    const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
    const [mergeProjectId, setMergeProjectId] = useState<string>('');
    const [mergeSubProjectId, setMergeSubProjectId] = useState<string>('');
    const [tasksToMerge, setTasksToMerge] = useState<number[]>([]);
    const [mergedTaskName, setMergedTaskName] = useState('');
    const [mergedTaskIdentifier, setMergedTaskIdentifier] = useState('');
    const [mergedTaskCodification, setMergedTaskCodification] = useState<string>('');
    const [mergeErrors, setMergeErrors] = useState<Record<string, string>>({});

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deletingTask, setDeletingTask] = useState<Task | null>(null);

    const groupedTasks = useMemo(() => {
        const result: ({ type: 'project'; data: Project } | { type: 'subproject'; data: SubProject } | { type: 'task'; data: Task })[] = [];

        if (!filters.projectId) {
            // No project selected, show all
            projects.forEach(project => {
                const projectSubProjects = subProjects.filter(sp => sp.projectId === project.id);
                const tasksForProject = projectSubProjects.flatMap(sp => tasks.filter(t => t.subProjectId === sp.id));

                if (tasksForProject.length > 0) {
                    result.push({ type: 'project', data: project });

                    projectSubProjects.forEach(sp => {
                        const tasksForSubProject = tasks.filter(t => t.subProjectId === sp.id);
                        if (tasksForSubProject.length > 0) {
                            result.push({ type: 'subproject', data: sp });
                            tasksForSubProject.forEach(task => {
                                result.push({ type: 'task', data: task });
                            });
                        }
                    });
                }
            });
        } else {
            // Project selected, show only its sub-projects and tasks
            const projectSubProjects = subProjects.filter(sp => sp.projectId === parseInt(filters.projectId));
            
            projectSubProjects.forEach(sp => {
                const tasksForSubProject = tasks.filter(t => t.subProjectId === sp.id);
                if (tasksForSubProject.length > 0) {
                    result.push({ type: 'subproject', data: sp });
                    tasksForSubProject.forEach(task => {
                        result.push({ type: 'task', data: task });
                    });
                }
            });
        }
        return result;
    }, [filters.projectId, projects, subProjects, tasks]);


    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setFilters({ ...filters, [e.target.name]: e.target.value });
    };

    // Task Modal Logic
    const openTaskModal = (task: Task | null) => {
        setEditingTask(task);
        setTaskForm(task || { status: 'Bloquée', codification: '' });
        setTaskErrors({});
        setIsTaskModalOpen(true);
    };
    
    const closeTaskModal = () => {
        setIsTaskModalOpen(false);
        setEditingTask(null);
    };

    const validateTask = () => {
        const errors: Record<string, string> = {};
        if (!taskForm.name) errors.name = "Le nom est requis.";
        if (!taskForm.identifier) errors.identifier = "L'identifiant est requis.";
        if (!taskForm.codification) errors.codification = "La codification est requise.";
        if (!taskForm.projectId) errors.projectId = "Le projet est requis.";
        if (!taskForm.subProjectId) errors.subProjectId = "Le sous-projet est requis.";
        setTaskErrors(errors);
        return Object.keys(errors).length === 0;
    };
    
    const handleTaskSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateTask()) return;
        if (editingTask) {
            dispatch({ type: 'UPDATE_TASK', payload: { ...editingTask, ...taskForm } });
        } else {
            // Let the server assign the ID (AUTO_INCREMENT)
            dispatch({ type: 'ADD_TASK', payload: { ...taskForm } as any });
        }
        closeTaskModal();
    };

    const openDeleteModal = (task: Task) => {
        setDeletingTask(task);
        setIsDeleteModalOpen(true);
    };

    const closeDeleteModal = () => {
        setDeletingTask(null);
        setIsDeleteModalOpen(false);
    };

    const handleTaskDeleteConfirm = () => {
        if (!deletingTask) return;
        if(hoursEntries.some(h => h.taskId === deletingTask.id)) {
            alert("Impossible de supprimer cette tâche car des heures y ont été enregistrées.");
            closeDeleteModal();
            return;
        }
        dispatch({ type: 'DELETE_TASK', payload: deletingTask.id });
        closeDeleteModal();
    };

    const handleStatusChange = (task: Task, newStatus: TaskStatus) => {
        dispatch({ type: 'UPDATE_TASK', payload: { ...task, status: newStatus } });
    };
    
    // Merge Modal Logic
    const openMergeModal = () => {
        setIsMergeModalOpen(true);
        setMergeErrors({});
    };

    const closeMergeModal = () => {
        setIsMergeModalOpen(false);
        setMergeProjectId('');
        setMergeSubProjectId('');
        setTasksToMerge([]);
        setMergedTaskName('');
        setMergedTaskIdentifier('');
        setMergedTaskCodification('');
    };
    
    const handleMergeSubmit = () => {
        const errors: Record<string, string> = {};
        if (tasksToMerge.length < 2) errors.tasksToMerge = "Sélectionnez au moins deux tâches à fusionner.";
        if (!mergedTaskName) errors.mergedTaskName = "Le nom de la nouvelle tâche est requis.";
        if (!mergedTaskIdentifier) errors.mergedTaskIdentifier = "L'identifiant de la nouvelle tâche est requis.";
        if (!mergedTaskCodification) errors.mergedTaskCodification = "La codification de la nouvelle tâche est requise.";

        setMergeErrors(errors);
        if (Object.keys(errors).length > 0) return;

        const newTask: Task = {
            // Let the server assign the ID for the merged task
            name: mergedTaskName,
            identifier: mergedTaskIdentifier,
            codification: mergedTaskCodification,
            projectId: parseInt(mergeProjectId),
            subProjectId: parseInt(mergeSubProjectId),
            status: 'En cours',
            description: `Tâche fusionnée à partir des tâches IDs: ${tasksToMerge.join(', ')}`
        };
        
        dispatch({ type: 'MERGE_TASKS', payload: { tasksToMerge, newTask } });
        closeMergeModal();
    };

    const handleTaskSelectionForMerge = (taskId: number) => {
        setTasksToMerge(prev => 
            prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
        );
    };
    
    const mergeableTasks = tasks.filter(t => t.projectId === parseInt(mergeProjectId) && t.subProjectId === parseInt(mergeSubProjectId) && t.status !== 'Fusionnée');

    return (
    <div>
        <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Tâches</h1>
            <div className="space-x-2">
                <Button onClick={() => openTaskModal(null)} className="flex items-center"><Plus size={20} className="mr-2"/> Créer une Tâche</Button>
                <Button onClick={openMergeModal} variant="cyan" className="flex items-center"><GitMerge size={20} className="mr-2"/> Fusionner des Tâches</Button>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 bg-white p-4 rounded-md shadow-sm">
            <Select label="Projet" name="projectId" value={filters.projectId} onChange={handleFilterChange}>
                <option value="">-- Afficher tous les projets --</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}</option>)}
            </Select>
        </div>

        <Table headers={['', 'Id', 'Codification', 'Nom de la tâche', 'Statut', 'Actions']}>
            {groupedTasks.length > 0 ? groupedTasks.map((item) => {
                if (item.type === 'project') {
                    return (
                        <tr key={`proj-${item.data.id}`} className="bg-blue-100">
                            <td colSpan={6} className="px-2 py-3 text-lg font-bold text-blue-800">
                                {item.data.projectName}
                            </td>
                        </tr>
                    );
                }
                if (item.type === 'subproject') {
                    return (
                        <tr key={`sp-${item.data.id}`} className="bg-gray-100">
                            <td colSpan={6} className="px-4 py-2 text-md font-bold text-gray-800">
                                {item.data.name}
                            </td>
                        </tr>
                    );
                }
                
                // item.type === 'task'
                const task = item.data;
                return (
                    <tr key={task.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-center">
                            <TaskStatusIcon status={task.status} />
                        </td>
                        <td className="px-6 py-4">{task.identifier}</td>
                        <td className="px-6 py-4">{task.codification}</td>
                        <td className="px-6 py-4 pl-8">{task.name}</td>
                        <td className="px-6 py-4">
                           {task.status === 'Fusionnée' ? (
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800`}>
                                    Fusionnée
                                </span>
                           ) : (
                                <select
                                    value={task.status}
                                    onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                                    className={`w-full text-xs p-1.5 rounded border-2 focus:outline-none focus:ring-1 focus:ring-primary-blue ${getStatusSelectClasses(task.status)}`}
                                >
                                    {STATUS_OPTIONS.map(status => (
                                        <option key={status} value={status}>{status}</option>
                                    ))}
                                </select>
                           )}
                        </td>
                        <td className="px-6 py-4 space-x-2">
                            <Button variant="warning" onClick={() => openTaskModal(task)} className="px-2 py-1 text-xs"><Edit size={16}/></Button>
                            <Button variant="danger" onClick={() => openDeleteModal(task)} className="px-2 py-1 text-xs"><Trash2 size={16}/></Button>
                        </td>
                    </tr>
                );
            }) : (
                <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-500">
                        {filters.projectId ? "Aucune tâche pour ce projet." : "Aucune tâche à afficher."}
                    </td>
                </tr>
            )}
        </Table>


        {/* Task Create/Edit Modal */}
        <Modal isOpen={isTaskModalOpen} onClose={closeTaskModal} title={editingTask ? "Éditer la Tâche" : "Créer une Tâche"}>
            <form onSubmit={handleTaskSubmit} className="space-y-4">
                <Select label="Projet" name="projectId" value={taskForm.projectId || ''} onChange={(e) => setTaskForm({...taskForm, projectId: parseInt(e.target.value), subProjectId: undefined })} error={taskErrors.projectId} required>
                    <option value="">Sélectionner un projet</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}</option>)}
                </Select>
                <Select label="Sous-projet" name="subProjectId" value={taskForm.subProjectId || ''} onChange={(e) => setTaskForm({...taskForm, subProjectId: parseInt(e.target.value)})} error={taskErrors.subProjectId} disabled={!taskForm.projectId} required>
                    <option value="">Sélectionner un sous-projet</option>
                    {subProjects.filter(sp => sp.projectId === taskForm.projectId).map(sp => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
                </Select>
                <Input label="Nom de la tâche" name="name" value={taskForm.name || ''} onChange={(e) => setTaskForm({...taskForm, name: e.target.value})} error={taskErrors.name} required />
                <Input label="Identifiant de la tâche" name="identifier" value={taskForm.identifier || ''} onChange={(e) => setTaskForm({...taskForm, identifier: e.target.value})} error={taskErrors.identifier} required />
                <Input label="Codification" name="codification" value={taskForm.codification || ''} onChange={(e) => setTaskForm({...taskForm, codification: e.target.value})} error={taskErrors.codification} required />
                <Select label="Statut" name="status" value={taskForm.status || ''} onChange={(e) => setTaskForm({...taskForm, status: e.target.value as TaskStatus})} required>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </Select>
                <Textarea label="Description" name="description" value={taskForm.description || ''} onChange={(e) => setTaskForm({...taskForm, description: e.target.value})} />
                <div className="flex justify-end space-x-3 pt-4">
                    <Button type="button" variant="secondary" onClick={closeTaskModal}>Annuler</Button>
                    <Button type="submit">Enregistrer</Button>
                </div>
            </form>
        </Modal>

        {/* Merge Tasks Modal */}
        <Modal isOpen={isMergeModalOpen} onClose={closeMergeModal} title="Fusionner des Tâches">
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <Select label="Projet" value={mergeProjectId} onChange={(e) => { setMergeProjectId(e.target.value); setMergeSubProjectId(''); setTasksToMerge([]); }}>
                        <option value="">Sélectionner un projet</option>
                        {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}</option>)}
                    </Select>
                    <Select label="Sous-projet" value={mergeSubProjectId} onChange={(e) => { setMergeSubProjectId(e.target.value); setTasksToMerge([]); }} disabled={!mergeProjectId}>
                        <option value="">Sélectionner un sous-projet</option>
                        {subProjects.filter(sp => sp.projectId === parseInt(mergeProjectId)).map(sp => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
                    </Select>
                </div>
                {mergeableTasks.length > 0 && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Sélectionnez les tâches à fusionner</label>
                        <div className="max-h-48 overflow-y-auto border border-gray-300 rounded-md p-2 space-y-2">
                            {mergeableTasks.map(task => (
                                <div key={task.id} className="flex items-center">
                                    <input type="checkbox" id={`task-${task.id}`} checked={tasksToMerge.includes(task.id)} onChange={() => handleTaskSelectionForMerge(task.id)} className="h-4 w-4 text-primary-blue border-gray-300 rounded focus:ring-primary-blue"/>
                                    <label htmlFor={`task-${task.id}`} className="ml-3 text-sm text-gray-700">{task.name} ({task.identifier})</label>
                                </div>
                            ))}
                        </div>
                        {mergeErrors.tasksToMerge && <p className="text-xs text-red-500 mt-1">{mergeErrors.tasksToMerge}</p>}
                    </div>
                )}
                <Input label="Nom de la nouvelle tâche" value={mergedTaskName} onChange={(e) => setMergedTaskName(e.target.value)} error={mergeErrors.mergedTaskName} />
                <Input label="Identifiant de la nouvelle tâche" value={mergedTaskIdentifier} onChange={(e) => setMergedTaskIdentifier(e.target.value)} error={mergeErrors.mergedTaskIdentifier} />
                <Input label="Codification de la nouvelle tâche" value={mergedTaskCodification} onChange={(e) => setMergedTaskCodification(e.target.value)} error={mergeErrors.mergedTaskCodification} />
                <div className="flex justify-end space-x-3 pt-4">
                    <Button type="button" variant="secondary" onClick={closeMergeModal}>Retour</Button>
                    <Button onClick={handleMergeSubmit}>Enregistrer</Button>
                </div>
            </div>
        </Modal>

        <Modal isOpen={isDeleteModalOpen} onClose={closeDeleteModal} title="Confirmer la suppression">
            <p>Êtes-vous sûr de vouloir supprimer la tâche "<strong>{deletingTask?.name}</strong>" ? Cette action est irréversible.</p>
            <div className="flex justify-end space-x-3 pt-4 mt-4 border-t">
                <Button type="button" variant="secondary" onClick={closeDeleteModal}>Annuler</Button>
                <Button variant="danger" onClick={handleTaskDeleteConfirm}>Supprimer</Button>
            </div>
        </Modal>
    </div>
    );
};

export default TasksPage;
