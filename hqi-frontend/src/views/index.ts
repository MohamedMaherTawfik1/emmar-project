import type { ComponentType } from 'react';
import type { SplitView } from '../bridge/reactViews';
import { hqi } from '../bridge/hqi';
import { AccountView } from './AccountView';
import { AiCenterView } from './AiCenterView';
import { AuditRoundsView } from './AuditRoundsView';
import { CallsView } from './CallsView';
import { CapaView } from './CapaView';
import { CloseDayView } from './CloseDayView';
import { ComplaintsView } from './ComplaintsView';
import { DeptView } from './DeptView';
import { ComplianceView } from './ComplianceView';
import { DocsView } from './DocsView';
import { ExtComplaintsView } from './ExtComplaintsView';
import { GlossaryView } from './GlossaryView';
import { GuestView } from './GuestView';
import { HomeView } from './HomeView';
import { IncidentsView } from './IncidentsView';
import { KpiView } from './KpiView';
import { MaintenanceView } from './MaintenanceView';
import { MessagesView } from './MessagesView';
import { PlanView } from './PlanView';
import { PubReportsView } from './PubReportsView';
import { RcaView } from './RcaView';
import { RoundsView } from './RoundsView';
import { ReportsView } from './ReportsView';
import { ReviewsView } from './ReviewsView';
import { SopReportsView } from './SopReportsView';
import { SuppliersView } from './SuppliersView';
import { TodayView } from './TodayView';
import { TrainingFilesView } from './TrainingFilesView';
import { TrainingView } from './TrainingView';
import { TrainingReportView } from './TrainingReportView';
import { WalksView } from './WalksView';

/**
 * Screens already moved to React, keyed by the legacy view key (`#gloss`, `#suppliers`…).
 * Add a screen here and it replaces the legacy one; remove it and the legacy one comes back.
 * Progress of every screen: docs/MIGRATION.md
 */
export const reactViews: Record<string, ComponentType> = {
  gloss: GlossaryView,
  suppliers: SuppliersView,
  pubrep: PubReportsView,
  maint: MaintenanceView,
  walks: WalksView,
  trrep: TrainingReportView,
  plan: PlanView,
  docs: DocsView,
  comp: ComplianceView,
  aic: AiCenterView,
  msgs: MessagesView,
  sopr: SopReportsView,
  trfile: TrainingFilesView,
  capa: CapaView,
  rca: RcaView,
  calls: CallsView,
  incidents: IncidentsView,
  deptf: DeptView,
  kpi: KpiView,
  complaints: ComplaintsView,
  ext: ExtComplaintsView,
  guest: GuestView,
  close: CloseDayView,
  reports: ReportsView,
  training: TrainingView,
  audr: AuditRoundsView,
  rounds: RoundsView,
  today: TodayView,
  home: HomeView,
  reviews: ReviewsView,
  account: AccountView,
};

/** Screens moved in part: when `legacy()` is true the legacy page is shown instead of the React one. */
export const splitViews: Record<string, SplitView> = {
  // «الجولات الميدانية» reopens the round left open on this device before each shell, as legacy shell() did, and
  // draws a round's report afresh on each shell (the React page itself is used for the round too now)
  rounds: { before: () => { const h = hqi(); h.roundsResume(); h.RUN.sumBuilt = false; }, legacy: () => false },
};
