import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Wind, Briefcase, Network, ListChecks, CalendarOff, BookOpen, X, FileSpreadsheet, Users } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';

const baseNavItems = [
  { to: '/dashboard', icon: <LayoutDashboard size={20} />, text: 'Dashboard' },
  { to: '/hours', icon: <Wind size={20} />, text: 'Ventilation des heures' },
  { to: '/projects', icon: <Briefcase size={20} />, text: 'Projets' },
  { to: '/sub-projects', icon: <Network size={20} />, text: 'Sous Projet' },
  { to: '/tasks', icon: <ListChecks size={20} />, text: 'Tâche' },
  { to: '/production-follow-up', icon: <FileSpreadsheet size={20} />, text: 'Suivi Production' },
  { to: '/leave', icon: <CalendarOff size={20} />, text: 'Congé' },
];

const adminNavItem = { to: '/users', icon: <Users size={20} />, text: 'Utilisateurs' };
const guideNavItem = { to: '/guide', icon: <BookOpen size={20} />, text: 'Guide' };


const Sidebar: React.FC<{ isOpen: boolean, setIsOpen: (isOpen: boolean) => void }> = ({ isOpen, setIsOpen }) => {
  const { state } = useAppContext();
  const { currentUser } = state;
  
  const navItems = [
    ...baseNavItems,
    ...(currentUser?.role === 'admin' ? [adminNavItem] : []),
    guideNavItem,
  ];

  const NavItem: React.FC<{ to: string, icon: React.ReactNode, text: string }> = ({ to, icon, text }) => (
    <NavLink
      to={to}
      onClick={() => setIsOpen(false)}
      className={({ isActive }) =>
        `flex items-center px-4 py-2.5 rounded-lg transition-colors duration-200 ${
          isActive
            ? 'bg-primary-blue text-white shadow-lg'
            : 'text-gray-600 hover:bg-gray-200'
        }`
      }
    >
      {icon}
      <span className="ml-4 font-medium">{text}</span>
    </NavLink>
  );

  return (
    <>
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden ${isOpen ? 'block' : 'hidden'}`}
        onClick={() => setIsOpen(false)}
      ></div>
      <aside
        className={`fixed top-0 left-0 h-full bg-white w-64 p-4 transform transition-transform duration-300 ease-in-out z-30 lg:relative lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } border-r-2 border-gray-200`}
      >
        <div className="flex justify-between items-center mb-8 lg:hidden">
            <h2 className="text-xl font-bold text-primary-blue">EIC Menu</h2>
            <button onClick={() => setIsOpen(false)}><X/></button>
        </div>
        <nav className="space-y-2">
            {navItems.map(item => <NavItem key={item.to} {...item} />)}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;