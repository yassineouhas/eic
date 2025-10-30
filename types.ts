import { ReactNode } from 'react';

export type ProjectLevel = 'N1' | 'N2' | 'N3';

export interface Project {
  id: number;
  clientName: string;
  projectName: string;
  startDate: string; // ISO string
  endDate: string; // ISO string
  description: string;
  niveau: ProjectLevel;
}

export interface SubProject {
  id: number;
  name: string;
  projectId: number;
  description:string;
}

export type TaskStatus = 'En cours' | 'Achevée' | 'Bloquée' | 'Fusionnée';

export interface Task {
  id: number;
  name: string;
  identifier: string;
  codification: string;
  projectId: number;
  subProjectId: number;
  status: TaskStatus;
  description: string;
}

export type Indice = string;

export interface HoursEntry {
  id: number;
  projectId: number;
  subProjectId: number;
  taskId: number;
  userId: string;
  indice: Indice;
  hoursSpent: number;
  description: string;
  date: string; // ISO string
  // New fields for production follow-up
  numero?: number;
  workItem?: string;
  prevu?: boolean;
  planchesA0?: number;
  dateDiffusion?: string; // ISO string
  tempsPrevu?: number;
  tempsControle?: number;
}

// NEW: User and Leave Management Types
export interface User {
  id: string;
  name: string;
  role: 'user' | 'admin';
  email: string;
  status: 'pending' | 'active' | 'inactive';
  password?: string; // never present from API; only used on signup forms
}

export type LeaveType = 'Journée entière' | 'Demi-journée';
export type HalfDayPeriod = 'Matin' | 'Après-midi';
export type LeaveStatus = 'en cours' | 'accepté' | 'refusé';

export interface LeaveDay {
  date: string; // ISO string YYYY-MM-DD
  type: LeaveType;
  period?: HalfDayPeriod;
}

export interface LeaveRequest {
  id: number;
  userId: string;
  userName: string;
  days: LeaveDay[];
  // Derived for display purposes
  startDate: string; // ISO string
  endDate: string; // ISO string
  numberOfDays: number;
  reason?: string;
  status: LeaveStatus;
  requestDate: string; // ISO string
  reviewedBy?: string; // Admin name
  reviewedAt?: string; // ISO string
  adminComment?: string;
}

export interface AppState {
  projects: Project[];
  subProjects: SubProject[];
  tasks: Task[];
  hoursEntries: HoursEntry[];
  users: User[];
  leaves: LeaveRequest[];
  currentUser: User | null;
}

export type Action =
  | { type: 'HYDRATE'; payload: Partial<AppState> }
  | { type: 'ADD_PROJECT'; payload: Project }
  | { type: 'UPDATE_PROJECT'; payload: Project }
  | { type: 'DELETE_PROJECT'; payload: number }
  | { type: 'ADD_SUBPROJECT'; payload: SubProject }
  | { type: 'UPDATE_SUBPROJECT'; payload: SubProject }
  | { type: 'DELETE_SUBPROJECT'; payload: number }
  | { type: 'ADD_TASK'; payload: Task }
  | { type: 'UPDATE_TASK'; payload: Task }
  | { type: 'DELETE_TASK'; payload: number }
  | { type: 'MERGE_TASKS'; payload: { tasksToMerge: number[], newTask: Task } }
  | { type: 'ADD_HOURS_ENTRY'; payload: HoursEntry }
  | { type: 'UPDATE_HOURS_ENTRY'; payload: HoursEntry }
  | { type: 'DELETE_HOURS_ENTRY'; payload: number }
  | { type: 'ADD_LEAVE_REQUEST'; payload: LeaveRequest }
  | { type: 'UPDATE_LEAVE_REQUEST'; payload: LeaveRequest }
  | { type: 'DELETE_LEAVE_REQUEST'; payload: number }
  | { type: 'LOGIN_SUCCESS'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'UPDATE_USER'; payload: User };
