import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { SubProject } from '../types';
import Table from '../components/common/Table';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Textarea from '../components/common/Textarea';
import { Plus, Edit, Trash2 } from 'lucide-react';

const SubProjectsPage: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const { projects, subProjects, tasks } = state;
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(projects.length > 0 ? projects[0].id : null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubProject, setEditingSubProject] = useState<SubProject | null>(null);
  const [formState, setFormState] = useState<Partial<SubProject>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingSubProject, setDeletingSubProject] = useState<SubProject | null>(null);


  const filteredSubProjects = useMemo(() => {
    return subProjects.filter(sp => sp.projectId === selectedProjectId);
  }, [subProjects, selectedProjectId]);

  const openModalForNew = () => {
    if (!selectedProjectId) {
      alert("Veuillez d'abord sélectionner un projet.");
      return;
    }
    setEditingSubProject(null);
    setFormState({ projectId: selectedProjectId });
    setErrors({});
    setIsModalOpen(true);
  };

  const openModalForEdit = (subProject: SubProject) => {
    setEditingSubProject(subProject);
    setFormState(subProject);
    setErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSubProject(null);
    setFormState({});
  };
  
  const openDeleteModal = (subProject: SubProject) => {
    setDeletingSubProject(subProject);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setDeletingSubProject(null);
    setIsDeleteModalOpen(false);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formState.name) newErrors.name = 'Le nom du sous-projet est requis.';
    if (!formState.projectId) newErrors.projectId = 'Un projet parent est requis.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (editingSubProject) {
      dispatch({ type: 'UPDATE_SUBPROJECT', payload: { ...formState, id: editingSubProject.id } as SubProject });
    } else {
      const newSubProject: SubProject = {
        id: Date.now(),
        ...formState,
      } as SubProject;
      dispatch({ type: 'ADD_SUBPROJECT', payload: newSubProject });
    }
    closeModal();
  };

  const handleDeleteConfirm = () => {
    if (!deletingSubProject) return;

    if(tasks.some(t => t.subProjectId === deletingSubProject.id)) {
        alert("Impossible de supprimer ce sous-projet car il a des tâches associées.");
        closeDeleteModal();
        return;
    }
    
    dispatch({ type: 'DELETE_SUBPROJECT', payload: deletingSubProject.id });
    closeDeleteModal();
  };
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormState({ ...formState, [name]: name === 'projectId' ? parseInt(value) : value });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Sous-Projets</h1>
        <Button onClick={openModalForNew} className="flex items-center" disabled={!selectedProjectId}>
          <Plus size={20} className="mr-2" />
          Créer un sous-projet
        </Button>
      </div>

      <div className="mb-4 bg-white p-4 rounded-md shadow-sm">
        <label htmlFor="project-filter" className="block text-sm font-medium text-gray-700 mb-2">
            Filtrer par projet
        </label>
        <Select id="project-filter" label="" value={selectedProjectId ?? ''} onChange={(e) => setSelectedProjectId(Number(e.target.value))}>
          {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}</option>)}
        </Select>
      </div>

      <Table headers={['Nom du sous-projet', 'Projet', 'Actions']}>
        {filteredSubProjects.map((sp) => {
          const project = projects.find(p => p.id === sp.projectId);
          return (
            <tr key={sp.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{sp.name}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{project?.projectName}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                <Button variant="warning" onClick={() => openModalForEdit(sp)} className="px-2 py-1 text-xs"><Edit size={16} /></Button>
                <Button variant="danger" onClick={() => openDeleteModal(sp)} className="px-2 py-1 text-xs"><Trash2 size={16} /></Button>
              </td>
            </tr>
          );
        })}
      </Table>
      {filteredSubProjects.length === 0 && <p className="text-center text-gray-500 mt-4">Aucun sous-projet pour ce projet.</p>}
      
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingSubProject ? 'Éditer le sous-projet' : 'Créer un sous-projet'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select label="Projet" name="projectId" value={formState.projectId || ''} onChange={handleChange} error={errors.projectId} required disabled={!!editingSubProject}>
            <option value="">Sélectionner un projet</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}</option>)}
          </Select>
          <Input label="Nom du sous-projet" name="name" value={formState.name || ''} onChange={handleChange} error={errors.name} required />
          <Textarea label="Description" name="description" value={formState.description || ''} onChange={handleChange} />
          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="secondary" onClick={closeModal}>Annuler</Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>
      
      <Modal isOpen={isDeleteModalOpen} onClose={closeDeleteModal} title="Confirmer la suppression">
          <p>Êtes-vous sûr de vouloir supprimer le sous-projet "<strong>{deletingSubProject?.name}</strong>" ? Cette action est irréversible.</p>
          <div className="flex justify-end space-x-3 pt-4 mt-4 border-t">
              <Button type="button" variant="secondary" onClick={closeDeleteModal}>Annuler</Button>
              <Button variant="danger" onClick={handleDeleteConfirm}>Supprimer</Button>
          </div>
      </Modal>
    </div>
  );
};

export default SubProjectsPage;