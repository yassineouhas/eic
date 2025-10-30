
import React from 'react';
import { Briefcase, ListChecks, Clock, CalendarCheck, Plus } from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { isThisMonth, parseISO } from 'date-fns';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { Link } from 'react-router-dom';
import { formatDate } from '../utils/helpers';

const DashboardPage: React.FC = () => {
  const { state } = useAppContext();
  const { projects, tasks, hoursEntries } = state;

  const totalProjects = projects.length;
  const activeTasks = tasks.filter(t => t.status === 'En cours').length;
  
  const totalHoursThisMonth = hoursEntries
    .filter(h => isThisMonth(parseISO(h.date)))
    .reduce((sum, h) => sum + h.hoursSpent, 0);

  const upcomingDeadlines = projects
    .filter(p => parseISO(p.endDate) > new Date())
    .sort((a, b) => parseISO(a.endDate).getTime() - parseISO(b.endDate).getTime())
    .slice(0, 3);

  const recentActivity = [...hoursEntries]
    .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime())
    .slice(0, 5)
    .map(h => {
        const task = tasks.find(t => t.id === h.taskId);
        return {...h, taskName: task?.name || 'Tâche inconnue'};
    });


  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Tableau de Bord</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card title="Projets au total" value={totalProjects} icon={<Briefcase className="text-white" />} color="bg-blue-500" />
        <Card title="Tâches actives" value={activeTasks} icon={<ListChecks className="text-white" />} color="bg-green-500" />
        <Card title="Heures ce mois-ci" value={`${totalHoursThisMonth.toFixed(1)}h`} icon={<Clock className="text-white" />} color="bg-yellow-500" />
        <Card title="Projets à venir" value={upcomingDeadlines.length} icon={<CalendarCheck className="text-white" />} color="bg-purple-500" />
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-2/3 bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">Activité Récente</h2>
          <div className="space-y-4">
            {recentActivity.map(activity => (
              <div key={activity.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                <div>
                  <p className="font-semibold">{activity.taskName}</p>
                  <p className="text-sm text-gray-500">{activity.description}</p>
                </div>
                <div className="text-right">
                    <p className="font-bold text-primary-blue">{activity.hoursSpent}h</p>
                    <p className="text-xs text-gray-400">{formatDate(activity.date)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:w-1/3 space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4">Actions Rapides</h2>
                <div className="flex flex-col space-y-3">
                    <Link to="/projects"><Button className="w-full justify-center flex items-center"><Plus size={16} className="mr-2"/> Ajouter un Projet</Button></Link>
                    <Link to="/tasks"><Button className="w-full justify-center flex items-center" variant="cyan"><Plus size={16} className="mr-2"/> Créer une Tâche</Button></Link>
                    <Link to="/hours"><Button className="w-full justify-center flex items-center" variant="secondary"><Plus size={16} className="mr-2"/> Saisir des Heures</Button></Link>
                </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4">Échéances Proches</h2>
                <div className="space-y-3">
                    {upcomingDeadlines.length > 0 ? upcomingDeadlines.map(p => (
                        <div key={p.id} className="flex justify-between">
                            <span className="font-medium">{p.projectName}</span>
                            <span className="text-sm text-red-500">{formatDate(p.endDate)}</span>
                        </div>
                    )) : <p className="text-gray-500 text-sm">Aucune échéance à venir.</p>}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
