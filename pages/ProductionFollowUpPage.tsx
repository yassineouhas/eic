import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import Select from '../components/common/Select';
import Button from '../components/common/Button';
import { Download } from 'lucide-react';
import { formatDate, exportProductionFollowUpToExcel } from '../utils/helpers';
import { HoursEntry } from '../types';

const ProductionFollowUpPage: React.FC = () => {
    const { state } = useAppContext();
    const { projects, subProjects, tasks, hoursEntries, users } = state;

    const [selectedProjectId, setSelectedProjectId] = useState<string>(projects.length > 0 ? String(projects[0].id) : '');

    const processedData = useMemo(() => {
        if (!selectedProjectId) return [];

        const filteredEntries = hoursEntries.filter(entry => entry.projectId === parseInt(selectedProjectId));

        // FIX: Change accumulator type from Record<number, ...> to Record<string, ...> to fix type inference with Object.entries.
        const groupedBySubProject = filteredEntries.reduce((acc, entry) => {
            (acc[entry.subProjectId] = acc[entry.subProjectId] || []).push(entry);
            return acc;
        }, {} as Record<string, HoursEntry[]>);

        return Object.keys(groupedBySubProject).map((subProjectId) => {
            const entries = groupedBySubProject[subProjectId];
            const subProject = subProjects.find(sp => sp.id === parseInt(subProjectId));
            
            // FIX: Change accumulator type from Record<number, ...> to Record<string, ...> to fix type inference with Object.entries.
            const groupedByTask = entries.reduce((acc, entry) => {
                (acc[entry.taskId] = acc[entry.taskId] || []).push(entry);
                return acc;
            }, {} as Record<string, HoursEntry[]>);

            const tasksData = Object.keys(groupedByTask).map((taskId) => {
                const taskEntries = groupedByTask[taskId];
                const task = tasks.find(t => t.id === parseInt(taskId));
                const totalHours = taskEntries.reduce((sum, e) => sum + e.hoursSpent, 0);
                return {
                    task,
                    entries: taskEntries,
                    totalHours,
                    rowSpan: taskEntries.length
                };
            });

            return {
                subProject,
                tasksData,
                rowSpan: entries.length,
            };
        });
    }, [selectedProjectId, hoursEntries, subProjects, tasks]);
    
    const handleExport = () => {
        if (!selectedProjectId) return;
        const entriesToExport = hoursEntries.filter(entry => entry.projectId === parseInt(selectedProjectId));
        const selectedProject = projects.find(p => p.id === parseInt(selectedProjectId));
        exportProductionFollowUpToExcel(entriesToExport, subProjects, tasks, users, selectedProject?.projectName || '');
    };

    return (
        <div>
            <div className="bg-white p-4 rounded-lg shadow-md">
                <div className="bg-[#007070] text-white text-center py-2 text-xl font-bold">
                    FICHIER DE SUIVI DE PRODUCTION DES DOCUMENTS :
                </div>
                <div className="flex items-center justify-between p-2 border-b-8 border-[#B2DFDB]">
                    <div className="w-1/3"></div>
                    <div className="w-1/3">
                        <Select label="" name="project" value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)}>
                            {projects.map(p => <option key={p.id} value={p.id}>{p.projectName}</option>)}
                        </Select>
                    </div>
                    <div className="w-1/3 flex justify-end">
                       <Button onClick={handleExport} className="flex items-center">
                           <Download size={16} className="mr-2" />
                           Exporter en Excel
                       </Button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse">
                        <thead className="bg-[#4DB6AC] text-white">
                            <tr>
                                <th colSpan={9} className="border border-black p-1">Information des documents</th>
                                <th colSpan={5} className="border border-black p-1">Première émission et détail des modifications effectuées</th>
                            </tr>
                            <tr>
                                {['Sous Project', 'Tache', 'Codification', 'Numéro de tache', 'Work Item (indice)', 'Prévu/Non prévu', 'Nombre de planches A0', 'Date de diffusion', 'Description', 'Temps prévu (H) par tache', 'Temps passé (h)', 'Elaboré par', 'Temps de contrôle/suivi', 'Total Hours'].map(h => (
                                    <th key={h} className="border border-black p-1 text-sm font-medium">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {processedData.map((spData) => (
                                spData.tasksData.map((taskData, taskIndex) => (
                                    taskData.entries.map((entry, entryIndex) => {
                                        const user = users.find(u => u.id === entry.userId);
                                        return (
                                            <tr key={entry.id} className="bg-white even:bg-gray-50">
                                                {taskIndex === 0 && entryIndex === 0 && (
                                                    <td rowSpan={spData.rowSpan} className="border border-black p-1 align-top text-center font-bold">{spData.subProject?.name}</td>
                                                )}
                                                {entryIndex === 0 && (
                                                    <>
                                                        <td rowSpan={taskData.rowSpan} className="border border-black p-1 align-top">{taskData.task?.name}</td>
                                                        <td rowSpan={taskData.rowSpan} className="border border-black p-1 align-top">{taskData.task?.codification}</td>
                                                    </>
                                                )}
                                                <td className="border border-black p-1 text-center">{taskData.task?.identifier}</td>
                                                <td className="border border-black p-1 text-center">{entry.indice}</td>
                                                <td className="border border-black p-1 text-center"></td>
                                                <td className="border border-black p-1 text-center"></td>
                                                <td className="border border-black p-1 text-center">{formatDate(entry.dateDiffusion)}</td>
                                                <td className="border border-black p-1">{entry.description}</td>
                                                <td className="border border-black p-1 text-center"></td>
                                                <td className="border border-black p-1 text-center">{entry.hoursSpent}</td>
                                                <td className="border border-black p-1 text-center">{user?.name}</td>
                                                <td className="border border-black p-1 text-center"></td>
                                                {entryIndex === 0 && (
                                                    <td rowSpan={taskData.rowSpan} className="border border-black p-1 align-middle text-center font-bold">{taskData.totalHours}</td>
                                                )}
                                            </tr>
                                        )
                                    })
                                ))
                            ))}
                             {processedData.length === 0 && (
                                <tr>
                                    <td colSpan={14} className="text-center p-4">Aucune donnée pour le projet sélectionné.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ProductionFollowUpPage;