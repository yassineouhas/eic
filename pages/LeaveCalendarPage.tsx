import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../components/common/Button';
import { LeaveRequest } from '../types';
import { Link } from 'react-router-dom';

const LeaveCalendarPage: React.FC = () => {
    const { state } = useAppContext();
    const { leaves, currentUser } = state;
    const [currentMonth, setCurrentMonth] = useState(new Date('2025-11-15'));
    const [filter, setFilter] = useState<'all' | 'me'>(currentUser.role === 'admin' ? 'all' : 'me');

    const weekStartsOn = 1; // Monday

    const filteredLeaves = useMemo(() => {
        if (filter === 'me') {
            return leaves.filter(l => l.userId === currentUser.id);
        }
        return leaves;
    }, [leaves, filter, currentUser]);

    const renderHeader = () => (
        <div className="flex flex-col md:flex-row items-center justify-between mb-4 gap-4">
            <div className="flex items-center space-x-2">
                <Button variant="secondary" onClick={() => setCurrentMonth(new Date())}>Aujourd'hui</Button>
                <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 rounded-full hover:bg-gray-200"><ChevronLeft /></button>
                <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 rounded-full hover:bg-gray-200"><ChevronRight /></button>
                <h2 className="text-xl font-semibold capitalize">{format(currentMonth, 'MMMM yyyy', { locale: fr })}</h2>
            </div>
            <div className="flex items-center gap-2">
                {currentUser.role === 'admin' && (
                     <div className="flex rounded-md shadow-sm">
                        <button onClick={() => setFilter('all')} className={`px-4 py-2 text-sm font-medium rounded-l-md ${filter === 'all' ? 'bg-primary-blue text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}>Tous les salariés</button>
                        <button onClick={() => setFilter('me')} className={`px-4 py-2 text-sm font-medium rounded-r-md border-l border-gray-200 ${filter === 'me' ? 'bg-primary-blue text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}>Mes congés</button>
                    </div>
                )}
                 <Link to="/leave">
                    <Button>Retour à la liste</Button>
                </Link>
            </div>
        </div>
    );
    
    const renderDays = () => {
        const days = [];
        const date = startOfWeek(new Date(), { weekStartsOn });
        for (let i = 0; i < 7; i++) {
            days.push(<div key={i} className="text-center font-semibold text-sm capitalize">{format(addDays(date, i), 'eee', { locale: fr })}.</div>);
        }
        return <div className="grid grid-cols-7">{days}</div>;
    };

    const getStatusColor = (status: LeaveRequest['status']) => {
        switch (status) {
            case 'accepté': return 'bg-green-200 border-green-400 text-green-800';
            case 'en cours': return 'bg-yellow-200 border-yellow-400 text-yellow-800';
            case 'refusé': return 'bg-red-200 border-red-400 text-red-800';
            default: return 'bg-gray-200 border-gray-400 text-gray-800';
        }
    }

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
                const leavesForDay = filteredLeaves
                    .map(leave => {
                        const dayDetail = leave.days.find(d => isSameDay(parseISO(d.date), cloneDay));
                        return dayDetail ? { ...leave, dayDetail } : null;
                    })
                    .filter((item): item is NonNullable<typeof item> => item !== null);

                days.push(
                    <div
                        key={day.toString()}
                        className={`border border-gray-200 p-1 flex flex-col h-28 ${!isSameMonth(day, monthStart) ? 'bg-gray-50' : 'bg-white'}`}
                    >
                        <span className={`self-end text-xs font-medium ${isSameDay(day, new Date()) ? 'bg-primary-blue text-white rounded-full h-5 w-5 flex items-center justify-center' : ''}`}>
                            {format(day, 'd')}
                        </span>
                        <div className="flex-grow overflow-y-auto text-xs space-y-1">
                           {leavesForDay.map(leaveWithDetail => (
                                <div key={leaveWithDetail.id} title={`${leaveWithDetail.userName} - ${leaveWithDetail.status}`} className={`p-1 rounded truncate border-l-4 text-xs ${getStatusColor(leaveWithDetail.status)}`}>
                                   {leaveWithDetail.userName}
                                   {leaveWithDetail.dayDetail.type === 'Demi-journée' && <span className="font-bold ml-1">({leaveWithDetail.dayDetail.period === 'Matin' ? 'M' : 'AM'})</span>}
                                </div>
                           ))}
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

    return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h1 className="text-3xl font-bold text-gray-800 mb-4">Calendrier des congés</h1>
            {renderHeader()}
            {renderDays()}
            {renderCells()}
        </div>
    );
};

export default LeaveCalendarPage;
