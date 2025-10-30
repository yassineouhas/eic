import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { Project, SubProject, Task, TaskStatus } from '../types';
import Table from '../components/common/Table';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import Textarea from '../components/common/Textarea';
import Select from '../components/common/Select';
import { Plus, Edit, Trash2, Eye } from 'lucide-react';
import { formatDate } from '../utils/helpers';
import { formatISO, parseISO } from 'date-fns';

const TaskStatusIcon: React.FC<{ status: TaskStatus }> = ({ status }) => {
  let icon = '';
  switch (status) {
    case 'Achevée':
      icon = '✅';
      break;
    case 'Bloquée':
      icon = '❌';
      break;
    case 'En cours':
      icon = '⏳';
      break;
    case 'Fusionnée':
      icon = '🔗';
      break;
    default:
      icon = '';
  }
  return <span className="mr-2" title={status}>{icon}</span>;
};


const ProjectsPage: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const { projects, subProjects, tasks } = state;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingProject, setViewingProject] = useState<Project | null>(null);
  const [formState, setFormState] = useState<Partial<Project>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  const openModalForNew = () => {
    setEditingProject(null);
    setFormState({ 
      startDate: formatISO(new Date(), { representation: 'date' }), 
      endDate: formatISO(new Date(), { representation: 'date' }),
      niveau: 'N1',
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const openModalForEdit = (project: Project) => {
    setEditingProject(project);
    setFormState(project);
    setErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProject(null);
    setFormState({});
  };

  const openViewModal = (project: Project) => {
    setViewingProject(project);
    setIsViewModalOpen(true);
  };

  const closeViewModal = () => {
    setIsViewModalOpen(false);
    setViewingProject(null);
  };

  const openDeleteModal = (project: Project) => {
    setDeletingProject(project);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setDeletingProject(null);
    setIsDeleteModalOpen(false);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formState.clientName) newErrors.clientName = 'Le nom du client est requis.';
    if (!formState.projectName) newErrors.projectName = 'Le nom du projet est requis.';
    if (!formState.startDate) newErrors.startDate = 'La date de début est requise.';
    if (!formState.endDate) newErrors.endDate = 'La date de fin est requise.';
    if (!formState.niveau) newErrors.niveau = 'Le niveau du projet est requis.';
    if (formState.startDate && formState.endDate && formState.startDate > formState.endDate) {
      newErrors.endDate = 'La date de fin doit être après la date de début.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    
    if (editingProject) {
      dispatch({ type: 'UPDATE_PROJECT', payload: { ...formState, id: editingProject.id } as Project });
    } else {
      const nextProjectId = state.projects.length > 0 ? Math.max(...state.projects.map(p => p.id)) + 1 : 1;
      const newProject: Project = {
        id: nextProjectId,
        ...formState,
      } as Project;

      dispatch({ type: 'ADD_PROJECT', payload: newProject });

      if (newProject.niveau === 'N1') {
        const nextSubProjectId = state.subProjects.length > 0 ? Math.max(...state.subProjects.map(sp => sp.id)) + 1 : 1;
        const newSubProject: SubProject = {
          id: nextSubProjectId,
          name: newProject.projectName,
          projectId: newProject.id,
          description: 'Sous-projet principal généré automatiquement.'
        };
        dispatch({ type: 'ADD_SUBPROJECT', payload: newSubProject });
        
        const maxTaskId = state.tasks.length > 0 ? Math.max(...state.tasks.map(t => t.id)) : 0;
        
        const task1: Task = {
          id: maxTaskId + 1,
          name: 'ingenierie',
          identifier: `ING-${maxTaskId + 1}`,
          codification: `ING-${newSubProject.name}`,
          projectId: newProject.id,
          subProjectId: newSubProject.id,
          status: 'Bloquée',
          description: ''
        };
        dispatch({ type: 'ADD_TASK', payload: task1 });
        
        const task2: Task = {
          id: maxTaskId + 2,
          name: 'design',
          identifier: `DES-${maxTaskId + 2}`,
          codification: `DES-${newSubProject.name}`,
          projectId: newProject.id,
          subProjectId: newSubProject.id,
          status: 'Bloquée',
          description: ''
        };
        dispatch({ type: 'ADD_TASK', payload: task2 });
      }
    }
    closeModal();
  };

  const handleDeleteConfirm = () => {
    if (!deletingProject) return;
    const hasDependencies = subProjects.some(sp => sp.projectId === deletingProject.id) || tasks.some(t => t.projectId === deletingProject.id);
    if(hasDependencies) {
        alert("Impossible de supprimer ce projet car il a des sous-projets ou des tâches associés.");
        closeDeleteModal();
        return;
    }
    dispatch({ type: 'DELETE_PROJECT', payload: deletingProject.id });
    closeDeleteModal();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormState({ ...formState, [e.target.name]: e.target.value });
  };
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Projets</h1>
        <Button onClick={openModalForNew} className="flex items-center">
          <Plus size={20} className="mr-2" />
          Ajouter un projet
        </Button>
      </div>

      <Table headers={['ID', 'Client', 'Nom du projet', 'Niveau', 'Actions']}>
        {projects.map((project) => (
          <tr key={project.id} className="hover:bg-gray-50">
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{project.id}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{project.clientName}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{project.projectName}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{project.niveau}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
              <Button variant="cyan" onClick={() => openViewModal(project)} className="px-2 py-1 text-xs">
                  <Eye size={16} />
              </Button>
              <Button variant="warning" onClick={() => openModalForEdit(project)} className="px-2 py-1 text-xs">
                <Edit size={16} />
              </Button>
              <Button variant="danger" onClick={() => openDeleteModal(project)} className="px-2 py-1 text-xs">
                <Trash2 size={16} />
              </Button>
            </td>
          </tr>
        ))}
      </Table>

      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingProject ? 'Éditer le projet' : 'Ajouter un projet'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Nom du client" name="clientName" value={formState.clientName || ''} onChange={handleChange} error={errors.clientName} required />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Nom du projet" name="projectName" value={formState.projectName || ''} onChange={handleChange} error={errors.projectName} required />
            <Select label="Niveau du projet" name="niveau" value={formState.niveau || ''} onChange={handleChange} error={errors.niveau} required>
              <option value="N1">N1</option>
              <option value="N2">N2</option>
              <option value="N3">N3</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Date de début" name="startDate" type="date" value={formState.startDate ? formatISO(parseISO(formState.startDate), { representation: 'date'}) : ''} onChange={handleChange} error={errors.startDate} required />
            <Input label="Date de fin" name="endDate" type="date" value={formState.endDate ? formatISO(parseISO(formState.endDate), { representation: 'date'}) : ''} onChange={handleChange} error={errors.endDate} required />
          </div>
          <Textarea label="Description" name="description" value={formState.description || ''} onChange={handleChange} />
          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="secondary" onClick={closeModal}>Annuler</Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isViewModalOpen} onClose={closeViewModal} title={`Détails du projet: ${viewingProject?.projectName}`}>
        {viewingProject && (() => {
            const projectTasks = tasks.filter(t => t.projectId === viewingProject.id);
            const completedProjectTasks = projectTasks.filter(t => t.status === 'Achevée').length;
            const projectProgress = projectTasks.length > 0 ? (completedProjectTasks / projectTasks.length) * 100 : 0;
            const projectSubProjects = subProjects.filter(sp => sp.projectId === viewingProject.id);

            return (
              <div className="space-y-6 text-gray-800">
                {/* Project Info */}
                <div className="space-y-2 p-4 border rounded-lg bg-gray-50">
                  <div className="flex justify-between">
                    <p><strong>Projet:</strong> {viewingProject.projectName}</p>
                    <p><strong>Client:</strong> {viewingProject.clientName}</p>
                  </div>
                  <p><strong>Niveau du projet :</strong> {viewingProject.niveau}</p>
                </div>

                {/* Project Stats */}
                <div className="space-y-3 p-4 border rounded-lg">
                    <div className="flex justify-between items-center">
                        <span>Nombre total des tâches du projet :</span>
                        <span className="font-bold text-lg">{projectTasks.length}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span>Nombre total des tâches achevées du projet :</span>
                        <span className="font-bold text-lg text-green-600">{completedProjectTasks}</span>
                    </div>
                    <div className="space-y-1">
                        <div className="flex justify-between items-center">
                            <span>Avancement du projet :</span>
                            <span className="font-bold text-lg text-primary-blue">{projectProgress.toFixed(2)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div className="bg-primary-blue h-2.5 rounded-full" style={{ width: `${projectProgress}%` }}></div>
                        </div>
                    </div>
                </div>

                {/* Sub-Projects Details */}
                <div>
                  <h3 className="text-xl font-semibold mb-3">Sous-projets</h3>
                  <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                    {projectSubProjects.length > 0 ? projectSubProjects.map(sp => {
                      const spTasks = tasks.filter(t => t.subProjectId === sp.id);
                      const completedSpTasks = spTasks.filter(t => t.status === 'Achevée').length;
                      const spProgress = spTasks.length > 0 ? (completedSpTasks / spTasks.length) * 100 : 0;
                      return (
                        <div key={sp.id} className="p-3 border rounded-md bg-white">
                          <h4 className="font-bold text-md text-cyan">{sp.name}</h4>
                          <div className="pl-4 text-sm space-y-2 mt-2">
                            <div className="flex justify-between">
                                <span>Nombre total des tâches:</span>
                                <span className="font-semibold">{spTasks.length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Nombre des tâches achevées:</span>
                                <span className="font-semibold text-green-600">{completedSpTasks}</span>
                            </div>
                            <div className="space-y-1">
                                <div className="flex justify-between">
                                    <span>Avancement:</span>
                                    <span className="font-semibold">{spProgress.toFixed(2)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-1.5">
                                    <div className="bg-cyan h-1.5 rounded-full" style={{ width: `${spProgress}%` }}></div>
                                </div>
                            </div>
                            <div>
                              <p className="font-semibold mt-2">Tâches:</p>
                              <ul className="space-y-1 text-gray-600">
                                {spTasks.map(task => (
                                  <li key={task.id} className="flex items-center">
                                    <TaskStatusIcon status={task.status} />
                                    <span>{task.name} <span className="text-xs font-mono bg-gray-200 px-1 rounded">{task.codification}</span> (id = {task.identifier})</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      );
                    }) : <p className="text-gray-500">Aucun sous-projet.</p>}
                  </div>
                </div>
                
                <div className="flex justify-end pt-4 border-t mt-4">
                  <Button type="button" variant="secondary" onClick={closeViewModal}>Fermer</Button>
                </div>
              </div>
            );
        })()}
      </Modal>

      <Modal isOpen={isDeleteModalOpen} onClose={closeDeleteModal} title="Confirmer la suppression">
          <p>Êtes-vous sûr de vouloir supprimer le projet "<strong>{deletingProject?.projectName}</strong>" ? Cette action est irréversible.</p>
          <div className="flex justify-end space-x-3 pt-4 mt-4 border-t">
              <Button type="button" variant="secondary" onClick={closeDeleteModal}>Annuler</Button>
              <Button variant="danger" onClick={handleDeleteConfirm}>Supprimer</Button>
          </div>
      </Modal>
    </div>
  );
};

export default ProjectsPage;