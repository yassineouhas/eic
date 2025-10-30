import React, { useState, useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { LeaveRequest, LeaveStatus, LeaveDay, LeaveType, HalfDayPeriod } from '../types';
import Table from '../components/common/Table';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import Textarea from '../components/common/Textarea';
import { Plus, Edit, Trash2, Eye, Check, X, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate } from '../utils/helpers';
import { format, parseISO, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, isWeekend } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Link } from 'react-router-dom';

const LeaveStatusBadge: React.FC<{ status: LeaveStatus }> = ({ status }) => {
    const baseClasses = "px-2 inline-flex text-xs leading-5 font-semibold rounded-full";
    const statusClasses = {
        'en cours': 'bg-yellow-100 text-yellow-800',
        'accepté': 'bg-green-100 text-green-800',
        'refusé': 'bg-red-100 text-red-800',
    };
    return <span className={`${baseClasses} ${statusClasses[status]}`}>{status}</span>;
};

// New Interactive Calendar for Leave Requests
const LeaveRequestCalendar: React.FC<{
    selectedDays: LeaveDay[],
    setSelectedDays: (days: LeaveDay[]) => void,
}> = ({ selectedDays, setSelectedDays }) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const handleDayClick = (day: Date) => {
        if (isWeekend(day)) return;
        const dayString = format(day, 'yyyy-MM-dd');
        const existingDay = selectedDays.find(d => d.date === dayString);

        if (existingDay) {
            // Cycle through options: Full -> AM -> PM -> None
            if (existingDay.type === 'Journée entière') {
                setSelectedDays(selectedDays.map(d => d.date === dayString ? { ...d, type: 'Demi-journée', period: 'Matin' } : d));
            } else if (existingDay.period === 'Matin') {
                setSelectedDays(selectedDays.map(d => d.date === dayString ? { ...d, type: 'Demi-journée', period: 'Après-midi' } : d));
            } else {
                setSelectedDays(selectedDays.filter(d => d.date !== dayString));
            }
        } else {
            setSelectedDays([...selectedDays, { date: dayString, type: 'Journée entière' }]);
        }
    };
    
    const renderHeader = () => (
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold capitalize">{format(currentMonth, 'MMMM yyyy', { locale: fr })}</h3>
            <div className="space-x-2">
                <button type="button" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1 rounded-full hover:bg-gray-200"><ChevronLeft size={20} /></button>
                <button type="button" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 rounded-full hover:bg-gray-200"><ChevronRight size={20} /></button>
            </div>
        </div>
    );
    
    const renderDaysOfWeek = () => {
        const days = [];
        const date = startOfWeek(currentMonth, { weekStartsOn: 1 });
        for (let i = 0; i < 7; i++) {
            days.push(<div key={i} className="text-center font-semibold text-xs capitalize text-gray-600">{format(addDays(date, i), 'eee', { locale: fr })}</div>);
        }
        return <div className="grid grid-cols-7">{days}</div>;
    };

    const renderCells = () => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
        const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
        
        let days = [];
        let day = startDate;
        let formattedDate = '';

        while (day <= endDate) {
            formattedDate = format(day, 'yyyy-MM-dd');
            const cloneDay = day;
            const selected = selectedDays.find(d => d.date === formattedDate);
            let cellClasses = "h-10 w-10 flex items-center justify-center rounded-full text-sm relative";
            let bgStyle = {};

            if (!isSameMonth(day, monthStart) || isWeekend(day)) {
                cellClasses += " text-gray-400 cursor-not-allowed";
            } else {
                cellClasses += " cursor-pointer hover:bg-blue-100";
            }
            
            if (selected) {
                cellClasses += " text-white font-bold";
                if (selected.type === 'Journée entière') {
                    bgStyle = { backgroundColor: '#F97316' }; // Orange
                } else {
                    bgStyle = {
                        background: `linear-gradient(to bottom, ${selected.period === 'Matin' ? '#F97316 50%, #FFFFFF 50%' : '#FFFFFF 50%, #F97316 50%'})`,
                        border: '2px solid #F97316',
                        color: '#000'
                    };
                }
            } else if (isSameDay(day, new Date())) {
                cellClasses += " bg-blue-500 text-white";
            }

            days.push(
                <div key={day.toString()} className="flex justify-center items-center p-1">
                    <button type="button" style={bgStyle} className={cellClasses} onClick={() => handleDayClick(cloneDay)} disabled={!isSameMonth(day, monthStart) || isWeekend(day)}>
                         {format(day, 'd')}
                         <span className="absolute bottom-0 right-0 text-xs font-bold" style={{color: '#F97316'}}>
                           {selected?.type === 'Demi-journée' ? (selected.period === 'Matin' ? 'M' : 'AM') : ''}
                         </span>
                    </button>
                </div>
            );
            day = addDays(day, 1);
        }
        return <div className="grid grid-cols-7 gap-y-1">{days}</div>;
    };

    return (
        <div>
            {renderHeader()}
            {renderDaysOfWeek()}
            {renderCells()}
        </div>
    );
};

const LeavePage: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { leaves, currentUser } = state;

    const [modal, setModal] = useState<'closed' | 'request' | 'details' | 'approve' | 'refuse' | 'delete'>('closed');
    const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);
    const [formDays, setFormDays] = useState<LeaveDay[]>([]);
    const [formReason, setFormReason] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [adminComment, setAdminComment] = useState('');

    const summary = useMemo(() => {
        if (formDays.length === 0) return { startDate: null, endDate: null, numberOfDays: 0 };
        const sortedDates = formDays.map(d => parseISO(d.date)).sort((a,b) => a.getTime() - b.getTime());
        const numberOfDays = formDays.reduce((sum, day) => sum + (day.type === 'Journée entière' ? 1 : 0.5), 0);
        return {
            startDate: sortedDates[0],
            endDate: sortedDates[sortedDates.length - 1],
            numberOfDays,
        };
    }, [formDays]);

    const handleOpenModal = (modalType: typeof modal, leave?: LeaveRequest) => {
        setModal(modalType);
        setSelectedLeave(leave || null);
        if (modalType === 'request') {
            setFormDays(leave ? leave.days : []);
            setFormReason(leave ? leave.reason || '' : '');
            setErrors({});
        }
        if (modalType === 'refuse' || modalType === 'approve') {
            setAdminComment(leave?.adminComment || '');
            setErrors({});
        }
    };
    
    const closeModal = () => {
        setModal('closed');
        setSelectedLeave(null);
    };

    const handleRequestSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (formDays.length === 0) {
            alert("Veuillez sélectionner au moins un jour de congé.");
            return;
        }

        const { startDate, endDate, numberOfDays } = summary;

        let payload: Partial<LeaveRequest> = {
            days: formDays,
            reason: formReason,
            startDate: startDate ? format(startDate, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx") : '',
            endDate: endDate ? format(endDate, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx") : '',
            numberOfDays,
        };
        
        if (selectedLeave) { // Editing
            const updatedPayload = { ...selectedLeave, ...payload } as LeaveRequest;
            if(currentUser.role === 'user' && updatedPayload.status === 'refusé') {
                updatedPayload.status = 'en cours';
                updatedPayload.adminComment = undefined;
                updatedPayload.reviewedAt = undefined;
                updatedPayload.reviewedBy = undefined;
            }
            dispatch({ type: 'UPDATE_LEAVE_REQUEST', payload: updatedPayload });
        } else { // Creating
            payload = {
                ...payload,
                id: Date.now(),
                userId: currentUser.id,
                userName: currentUser.name,
                requestDate: new Date().toISOString(),
                status: 'en cours',
            }
            dispatch({ type: 'ADD_LEAVE_REQUEST', payload: payload as LeaveRequest });
        }
        closeModal();
    };

    const handleDelete = () => {
        if (!selectedLeave) return;
        dispatch({ type: 'DELETE_LEAVE_REQUEST', payload: selectedLeave.id });
        closeModal();
    };
    
    const handleApproval = (status: 'accepté' | 'refusé') => {
        if (!selectedLeave) return;
        if (status === 'refusé' && !adminComment.trim()) {
            setErrors({ adminComment: 'Le motif du refus est requis.' });
            return;
        }
        
        const updatedLeave: LeaveRequest = {
            ...selectedLeave,
            status,
            reviewedBy: currentUser.name,
            reviewedAt: new Date().toISOString(),
            adminComment: adminComment.trim() || (status === 'accepté' ? 'Accepté' : '')
        };
        dispatch({ type: 'UPDATE_LEAVE_REQUEST', payload: updatedLeave });
        closeModal();
    };

    const userLeaves = useMemo(() => {
        if (currentUser.role === 'admin') return leaves;
        return leaves.filter(l => l.userId === currentUser.id);
    }, [leaves, currentUser]);

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800">Liste des congés</h1>
                <div className="space-x-2 flex items-center">
                    <Link to="/leave/calendar">
                        <Button variant="cyan" className="flex items-center">
                            <Calendar size={20} className="mr-2" /> Calendrier
                        </Button>
                    </Link>
                    <Button onClick={() => handleOpenModal('request')} className="flex items-center">
                        <Plus size={20} className="mr-2" /> Demander un congé
                    </Button>
                </div>
            </div>

            <Table headers={['Salarié', 'Début le', 'Fin le', 'Nombre de jours', 'Status', 'Actions']}>
                {userLeaves.map((leave) => {
                    const canUserEdit = currentUser.role === 'user' && (leave.status === 'en cours' || leave.status === 'refusé');
                    const canUserDelete = currentUser.role === 'user' && leave.status === 'en cours';
                    const canAdminManage = currentUser.role === 'admin';
                    
                    return (
                        <tr key={leave.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4">{leave.userName}</td>
                            <td className="px-6 py-4">{formatDate(leave.startDate)}</td>
                            <td className="px-6 py-4">{formatDate(leave.endDate)}</td>
                            <td className="px-6 py-4">{leave.numberOfDays}</td>
                            <td className="px-6 py-4"><LeaveStatusBadge status={leave.status} /></td>
                            <td className="px-6 py-4 space-x-1">
                                <Button variant="cyan" onClick={() => handleOpenModal('details', leave)} className="px-2 py-1 text-xs"><Eye size={16} /></Button>
                                {(canUserEdit || canAdminManage) && <Button variant="warning" onClick={() => handleOpenModal('request', leave)} className="px-2 py-1 text-xs"><Edit size={16} /></Button>}
                                {canAdminManage && leave.status === 'en cours' && (
                                    <>
                                        <Button onClick={() => handleOpenModal('approve', leave)} className="px-2 py-1 text-xs bg-success-green hover:bg-green-600"><Check size={16} /></Button>
                                        <Button variant="danger" onClick={() => handleOpenModal('refuse', leave)} className="px-2 py-1 text-xs"><X size={16} /></Button>
                                    </>
                                )}
                                {(canUserDelete || canAdminManage) && <Button variant="danger" onClick={() => handleOpenModal('delete', leave)} className="px-2 py-1 text-xs"><Trash2 size={16} /></Button>}
                            </td>
                        </tr>
                    );
                })}
            </Table>
            
            {/* Request/Edit Modal */}
            <Modal isOpen={modal === 'request'} onClose={closeModal} title={selectedLeave ? 'Éditer la demande' : 'Demander un congé'}>
                <form onSubmit={handleRequestSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2">
                           <LeaveRequestCalendar selectedDays={formDays} setSelectedDays={setFormDays} />
                        </div>
                        <div className="space-y-4">
                            <h3 className="font-semibold text-lg border-b pb-2">Récapitulatif</h3>
                            <div>
                                <label className="block text-sm font-medium text-gray-500">Date de début</label>
                                <p className="font-semibold">{summary.startDate ? formatDate(summary.startDate.toISOString()) : '...'}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-500">Date de fin</label>
                                <p className="font-semibold">{summary.endDate ? formatDate(summary.endDate.toISOString()) : '...'}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-500">Nombre de jours</label>
                                <p className="font-bold text-primary-blue text-xl">{summary.numberOfDays}</p>
                            </div>
                             <Textarea label="Raison (optionnel)" name="reason" value={formReason} onChange={(e) => setFormReason(e.target.value)} />
                        </div>
                    </div>
                    <div className="flex justify-end space-x-3 pt-6 border-t mt-6">
                        <Button type="button" variant="secondary" onClick={closeModal}>Annuler</Button>
                        <Button type="submit">Enregistrer</Button>
                    </div>
                </form>
            </Modal>

            {/* Details Modal */}
            <Modal isOpen={modal === 'details'} onClose={closeModal} title="Détails de la demande">
                {selectedLeave && (
                    <div className="space-y-3">
                        <p><strong>Salarié:</strong> {selectedLeave.userName}</p>
                        <p><strong>Période:</strong> {formatDate(selectedLeave.startDate)} au {formatDate(selectedLeave.endDate)}</p>
                        <p><strong>Nombre de jours:</strong> {selectedLeave.numberOfDays}</p>
                        <div><strong>Détails des jours:</strong>
                           <ul className="list-disc pl-5 mt-1">
                            {selectedLeave.days.map(day => (
                                <li key={day.date}>{formatDate(day.date)} - {day.type}{day.period ? ` (${day.period})` : ''}</li>
                            ))}
                           </ul>
                        </div>
                        <p><strong>Status:</strong> <LeaveStatusBadge status={selectedLeave.status} /></p>
                        {selectedLeave.reason && <p><strong>Raison:</strong> {selectedLeave.reason}</p>}
                        <hr className="my-2"/>
                        {selectedLeave.reviewedBy && (
                            <>
                                <p><strong>Traité par:</strong> {selectedLeave.reviewedBy}</p>
                                <p><strong>Traité le:</strong> {formatDate(selectedLeave.reviewedAt!)}</p>
                                <p><strong>Commentaire admin:</strong> {selectedLeave.adminComment}</p>
                            </>
                        )}
                         <div className="flex justify-end pt-4">
                            <Button type="button" variant="secondary" onClick={closeModal}>Fermer</Button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Approve Modal */}
            <Modal isOpen={modal === 'approve'} onClose={closeModal} title="Accepter la demande">
                <p>Êtes-vous sûr de vouloir accepter cette demande de congé ?</p>
                <Textarea label="Commentaire (optionnel)" value={adminComment} onChange={e => setAdminComment(e.target.value)} />
                <div className="flex justify-end space-x-3 pt-4">
                    <Button type="button" variant="secondary" onClick={closeModal}>Annuler</Button>
                    <Button onClick={() => handleApproval('accepté')} className="bg-success-green hover:bg-green-600">Accepter</Button>
                </div>
            </Modal>

             {/* Refuse Modal */}
             <Modal isOpen={modal === 'refuse'} onClose={closeModal} title="Refuser la demande">
                <p>Êtes-vous sûr de vouloir refuser cette demande de congé ?</p>
                <Textarea label="Motif du refus" value={adminComment} onChange={e => setAdminComment(e.target.value)} error={errors.adminComment} required />
                <div className="flex justify-end space-x-3 pt-4">
                    <Button type="button" variant="secondary" onClick={closeModal}>Annuler</Button>
                    <Button variant="danger" onClick={() => handleApproval('refusé')}>Refuser</Button>
                </div>
            </Modal>

            {/* Delete Modal */}
            <Modal isOpen={modal === 'delete'} onClose={closeModal} title="Supprimer la demande">
                 <p>Êtes-vous sûr de vouloir supprimer cette demande de congé ? Cette action est irréversible.</p>
                 <div className="flex justify-end space-x-3 pt-4">
                    <Button type="button" variant="secondary" onClick={closeModal}>Annuler</Button>
                    <Button variant="danger" onClick={handleDelete}>Supprimer</Button>
                </div>
            </Modal>
        </div>
    );
};

export default LeavePage;
