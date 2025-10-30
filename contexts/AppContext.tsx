import React, { createContext, useReducer, Dispatch, ReactNode, useEffect } from 'react';
import { AppState, Action, User } from '../types';

const AppContext = createContext<{ state: AppState; dispatch: Dispatch<Action> } | undefined>(undefined);

const appReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'HYDRATE':
      return { ...state, ...action.payload };

    // Project actions
    case 'ADD_PROJECT':
      return { ...state, projects: [...state.projects, action.payload] };
    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map((p) => (p.id === action.payload.id ? action.payload : p)),
      };
    case 'DELETE_PROJECT':
      return { ...state, projects: state.projects.filter((p) => p.id !== action.payload) };

    // SubProject actions
    case 'ADD_SUBPROJECT':
      return { ...state, subProjects: [...state.subProjects, action.payload] };
    case 'UPDATE_SUBPROJECT':
      return {
        ...state,
        subProjects: state.subProjects.map((sp) => (sp.id === action.payload.id ? action.payload : sp)),
      };
    case 'DELETE_SUBPROJECT':
      return { ...state, subProjects: state.subProjects.filter((sp) => sp.id !== action.payload) };

    // Task actions
    case 'ADD_TASK':
      return { ...state, tasks: [...state.tasks, action.payload] };
    case 'UPDATE_TASK':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.payload.id ? action.payload : t)),
      };
    case 'DELETE_TASK':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.payload) };
    case 'MERGE_TASKS': {
      const { tasksToMerge, newTask } = action.payload as any;
      const updatedTasks = state.tasks.map((task) =>
        tasksToMerge.includes(task.id) ? { ...task, status: 'FusionnǸe' as const } : task
      );
      return { ...state, tasks: [...updatedTasks, newTask] };
    }

    // HoursEntry actions
    case 'ADD_HOURS_ENTRY':
      return { ...state, hoursEntries: [...state.hoursEntries, action.payload] };
    case 'UPDATE_HOURS_ENTRY':
      return {
        ...state,
        hoursEntries: state.hoursEntries.map((h) => (h.id === action.payload.id ? action.payload : h)),
      };
    case 'DELETE_HOURS_ENTRY':
      return { ...state, hoursEntries: state.hoursEntries.filter((h) => h.id !== action.payload) };

    // LeaveRequest actions
    case 'ADD_LEAVE_REQUEST':
      return { ...state, leaves: [...state.leaves, action.payload] };
    case 'UPDATE_LEAVE_REQUEST':
      return {
        ...state,
        leaves: state.leaves.map((l) => (l.id === action.payload.id ? action.payload : l)),
      };
    case 'DELETE_LEAVE_REQUEST':
      return { ...state, leaves: state.leaves.filter((l) => l.id !== action.payload) };

    // Auth & users
    case 'LOGIN_SUCCESS':
      return { ...state, currentUser: action.payload };
    case 'LOGOUT':
      return { ...state, currentUser: null };
    case 'ADD_USER':
      return { ...state, users: [...state.users, action.payload] };
    case 'UPDATE_USER': {
      const updatedUsers = state.users.map((u) => (u.id === (action as any).payload.id ? (action as any).payload : u));
      const updatedCurrentUser = state.currentUser?.id === (action as any).payload.id ? (action as any).payload : state.currentUser;
      return { ...state, users: updatedUsers, currentUser: updatedCurrentUser };
    }

    default:
      return state;
  }
};

const emptyState: AppState = {
  projects: [],
  subProjects: [],
  tasks: [],
  hoursEntries: [],
  users: [],
  leaves: [],
  currentUser: null as User | null,
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, rawDispatch] = useReducer(appReducer, emptyState);

  // Load initial data from API and normalize to UI types
  useEffect(() => {
    const load = async () => {
      try {
        const base = 'http://localhost:3001/api';
        const [projectsRaw, users, subProjects, tasks, hoursEntriesRaw, leavesRaw] = await Promise.all([
          fetch(`${base}/projects`).then((r) => r.json()),
          fetch(`${base}/users`).then((r) => r.json()),
          fetch(`${base}/sub-projects`).then((r) => r.json()),
          fetch(`${base}/tasks`).then((r) => r.json()),
          fetch(`${base}/hours-entries`).then((r) => r.json()),
          fetch(`${base}/leaves`).then((r) => r.json()),
        ]);
        const toDateString = (d: any) => {
          if (!d) return undefined as any;
          if (typeof d === 'string') return d;
          if (d instanceof Date) return d.toISOString().slice(0, 10);
          // MySQL may return as object like { toISOString: fn } — try fallback
          try { return new Date(d).toISOString().slice(0, 10); } catch { return d; }
        };
        const projects = projectsRaw.map((p: any) => ({
          ...p,
          startDate: toDateString(p.startDate),
          endDate: toDateString(p.endDate),
        }));
        const hoursEntries = hoursEntriesRaw.map((h: any) => ({
          ...h,
          date: toDateString(h.date),
          dateDiffusion: toDateString(h.dateDiffusion),
          hoursSpent: Number(h.hoursSpent ?? 0),
          tempsPrevu: h.tempsPrevu == null ? undefined : Number(h.tempsPrevu),
          tempsControle: h.tempsControle == null ? undefined : Number(h.tempsControle),
          description: h.description == null ? '' : String(h.description),
        }));
        const leaves = leavesRaw.map((l: any) => ({
          ...l,
          startDate: toDateString(l.startDate),
          endDate: toDateString(l.endDate),
          requestDate: toDateString(l.requestDate),
          reviewedAt: toDateString(l.reviewedAt),
          days: Array.isArray(l.days) ? l.days.map((d: any) => ({ ...d, date: toDateString(d.date) })) : [],
        }));
        rawDispatch({ type: 'HYDRATE', payload: { projects, users, subProjects, tasks, hoursEntries, leaves } });
      } catch (e) {
        console.error('Failed to load from API', e);
      }
    };
    load();
  }, []);

  // API-aware dispatch wrapper so pages can keep using dispatch
  const dispatch: Dispatch<Action> = (action) => {
    const base = 'http://localhost:3001/api';
    switch (action.type) {
      case 'ADD_USER': {
        const body = (action as any).payload;
        fetch(`${base}/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then((r) => r.json())
          .then((created) => rawDispatch({ type: 'ADD_USER', payload: created } as any))
          .catch(console.error);
        return;
      }
      case 'UPDATE_USER': {
        const u: any = (action as any).payload;
        const targetId = u.id || (state.users.find(us => us.email === u.email)?.id);
        if (!targetId) {
          console.error('UPDATE_USER missing id; payload:', u);
          // Fallback: update locally to avoid UI dead-end
          return rawDispatch(action);
        }
        fetch(`${base}/users/${targetId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(u) })
          .then((r) => r.json())
          .then((updated) => rawDispatch({ type: 'UPDATE_USER', payload: updated } as any))
          .catch(console.error);
        return;
      }
      case 'ADD_PROJECT': {
        const body = (action as any).payload;
        fetch(`${base}/projects`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then((r) => r.json())
          .then((created) => rawDispatch({ type: 'ADD_PROJECT', payload: created } as any))
          .catch(console.error);
        return;
      }
      case 'UPDATE_PROJECT': {
        const p: any = (action as any).payload;
        fetch(`${base}/projects/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) })
          .then((r) => r.json())
          .then((updated) => rawDispatch({ type: 'UPDATE_PROJECT', payload: updated } as any))
          .catch(console.error);
        return;
      }
      case 'DELETE_PROJECT': {
        const id = (action as any).payload;
        fetch(`${base}/projects/${id}`, { method: 'DELETE' })
          .then(() => rawDispatch(action))
          .catch(console.error);
        return;
      }

      case 'ADD_SUBPROJECT': {
        const body = (action as any).payload;
        fetch(`${base}/sub-projects`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then((r) => r.json())
          .then((created) => rawDispatch({ type: 'ADD_SUBPROJECT', payload: created } as any))
          .catch(console.error);
        return;
      }
      case 'UPDATE_SUBPROJECT': {
        const sp: any = (action as any).payload;
        fetch(`${base}/sub-projects/${sp.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sp) })
          .then((r) => r.json())
          .then((updated) => rawDispatch({ type: 'UPDATE_SUBPROJECT', payload: updated } as any))
          .catch(console.error);
        return;
      }
      case 'DELETE_SUBPROJECT': {
        const id = (action as any).payload;
        fetch(`${base}/sub-projects/${id}`, { method: 'DELETE' })
          .then(() => rawDispatch(action))
          .catch(console.error);
        return;
      }

      case 'ADD_TASK': {
        const body = (action as any).payload;
        fetch(`${base}/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then((r) => r.json())
          .then((created) => rawDispatch({ type: 'ADD_TASK', payload: created } as any))
          .catch(console.error);
        return;
      }
      case 'UPDATE_TASK': {
        const t: any = (action as any).payload;
        fetch(`${base}/tasks/${t.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(t) })
          .then((r) => r.json())
          .then((updated) => rawDispatch({ type: 'UPDATE_TASK', payload: updated } as any))
          .catch(console.error);
        return;
      }
      case 'DELETE_TASK': {
        const id = (action as any).payload;
        fetch(`${base}/tasks/${id}`, { method: 'DELETE' })
          .then(() => rawDispatch(action))
          .catch(console.error);
        return;
      }
      case 'MERGE_TASKS': {
        const { tasksToMerge, newTask } = (action as any).payload;
        Promise.all([
          fetch(`${base}/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newTask) }).then((r) => r.json()),
          ...tasksToMerge.map((id: number) =>
            fetch(`${base}/tasks/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'FusionnǸe' }) }).then((r) => r.json())
          ),
        ])
          .then(() => rawDispatch(action as any))
          .catch(console.error);
        return;
      }

      case 'ADD_HOURS_ENTRY': {
        const body = (action as any).payload;
        fetch(`${base}/hours-entries`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then((r) => r.json())
          .then((created) => rawDispatch({ type: 'ADD_HOURS_ENTRY', payload: created } as any))
          .catch(console.error);
        return;
      }
      case 'UPDATE_HOURS_ENTRY': {
        const h: any = (action as any).payload;
        fetch(`${base}/hours-entries/${h.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(h) })
          .then((r) => r.json())
          .then((updated) => rawDispatch({ type: 'UPDATE_HOURS_ENTRY', payload: updated } as any))
          .catch(console.error);
        return;
      }
      case 'DELETE_HOURS_ENTRY': {
        const id = (action as any).payload;
        fetch(`${base}/hours-entries/${id}`, { method: 'DELETE' })
          .then(() => rawDispatch(action))
          .catch(console.error);
        return;
      }

      case 'ADD_LEAVE_REQUEST': {
        const body = (action as any).payload;
        fetch(`${base}/leaves`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then((r) => r.json())
          .then((created) => rawDispatch({ type: 'ADD_LEAVE_REQUEST', payload: created } as any))
          .catch(console.error);
        return;
      }
      case 'UPDATE_LEAVE_REQUEST': {
        const l: any = (action as any).payload;
        fetch(`${base}/leaves/${l.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(l) })
          .then((r) => r.json())
          .then((updated) => rawDispatch({ type: 'UPDATE_LEAVE_REQUEST', payload: updated } as any))
          .catch(console.error);
        return;
      }
      case 'DELETE_LEAVE_REQUEST': {
        const id = (action as any).payload;
        fetch(`${base}/leaves/${id}`, { method: 'DELETE' })
          .then(() => rawDispatch(action))
          .catch(console.error);
        return;
      }

      default:
        return rawDispatch(action);
    }
  };

  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
};

export default AppContext;
