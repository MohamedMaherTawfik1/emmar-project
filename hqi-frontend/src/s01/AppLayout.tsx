import type { ReactNode } from 'react';
import type { ApiClient,Principal } from './api';
import type { Tab } from './navigation';
import { GlobalHeader } from './GlobalHeader';
import { GlobalSidebar } from './GlobalSidebar';
export function AppLayout({me,api,active,onNavigate,onLogout,roleLabel,onOpenComplaints,sopEnabled,children}:{me:Principal;api:ApiClient;active:Tab;onNavigate:(tab:Tab)=>void;onLogout:()=>void;roleLabel:string;onOpenComplaints:()=>void;sopEnabled:boolean;children:ReactNode}){return <div className="app s01-app"><GlobalSidebar me={me} api={api} active={active} onNavigate={onNavigate} onLogout={onLogout} roleLabel={roleLabel} sopEnabled={sopEnabled}/><main><GlobalHeader me={me} api={api} onOpenComplaints={onOpenComplaints}/><div className="wrap">{children}</div></main></div>;}
