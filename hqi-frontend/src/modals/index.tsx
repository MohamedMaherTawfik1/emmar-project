import type { ComponentType } from 'react';
import { closeReactModal, openModal } from '../components/Modal';
import { CloseComplaint, ComplaintForm, EmailForm, MailCopy, XcCfgForm, XcForm, XcFwdForm } from './ComplaintModals';
import { CapaForm, DeptReplyForm, RcaDeptForm, RcaForm, SendToDept } from './CapaModals';
import { DpAddForm, DpForm, DrAccept, DrForm, DrReject, QuizForm, TpForm, TpImport, TpSend, TrainingForm, TrnCert, TrnCfgForm, TrnStageForm } from './TrainingModals';
import { AiRevForm, PfList, PfOpen, PfWhy, ReviewForm, RgForm, RvLinksForm, RwForm } from './ReviewModals';
import { GvrForm, MgForm, MsgAll, MsgForm, MsgTplForm, SnapForm } from './MessageModals';
import { BookingFile, CcForm, CwForm, CwManForm, IhEditForm, IhImportForm, WalkAiForm, WalkForm, WalkNewForm, WalkSendForm } from './WalkModals';
import { AiDocForm, CiForm, CmpForm, DocForm, IncForm, KiForm, LfForm, SopForm, SoprForm } from './SopModals';
import { GwForm, MrForm, MtForm, PlanForm, PubForm, RdForm, SchedForm, SupEval, SupForm, WoForm } from './PlanModals';
import { AiLog, AuditPreview, Editor, ExportMenu, FinishRound, MoreSheet, PendingWrites, RecreateGuide, SetupWizard, SurveyView, VidPlay } from './SystemModals';
import { Creds, DelegForm, HotelForm, MemberExists, MemberForm, MemberReactivated, PassForm, RoleForm, RoleRenameForm } from './AccountModals';

/**
 * The dialogs the app's logic (src/core) opens by name: `window.__hqiModal.open('member', { m, pass })` in place of
 * `modal(html)`. Each legacy function still does the rest (its submit handler, its checks, saving).
 * Progress: docs/MIGRATION.md («المرحلة التانية»).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const DIALOGS: Record<string, { C: ComponentType<any>; wide?: boolean }> = {
  member: { C: MemberForm },
  memberReactivated: { C: MemberReactivated },
  memberExists: { C: MemberExists },
  pass: { C: PassForm },
  creds: { C: Creds },
  role: { C: RoleForm },
  roleRename: { C: RoleRenameForm },
  hotel: { C: HotelForm },
  deleg: { C: DelegForm },
  complaint: { C: ComplaintForm },
  closeComplaint: { C: CloseComplaint },
  xc: { C: XcForm },
  xcFwd: { C: XcFwdForm },
  xcCfg: { C: XcCfgForm },
  email: { C: EmailForm },
  mailCopy: { C: MailCopy },
  capa: { C: CapaForm },
  rca: { C: RcaForm },
  rcaDept: { C: RcaDeptForm },
  deptReply: { C: DeptReplyForm },
  sendToDept: { C: SendToDept },
  training: { C: TrainingForm, wide: true },
  tp: { C: TpForm },
  trnStage: { C: TrnStageForm, wide: true },
  trnCfg: { C: TrnCfgForm },
  trnCert: { C: TrnCert },
  tpImport: { C: TpImport, wide: true },
  tpSend: { C: TpSend },
  quiz: { C: QuizForm },
  dr: { C: DrForm },
  drReject: { C: DrReject },
  drAccept: { C: DrAccept },
  dp: { C: DpForm },
  dpAdd: { C: DpAddForm },
  review: { C: ReviewForm },
  aiRev: { C: AiRevForm },
  rvLinks: { C: RvLinksForm },
  rw: { C: RwForm },
  pfWhy: { C: PfWhy },
  pfList: { C: PfList, wide: true },
  pfOpen: { C: PfOpen, wide: true },
  rg: { C: RgForm },
  msg: { C: MsgForm },
  msgTpl: { C: MsgTplForm, wide: true },
  msgAll: { C: MsgAll },
  mg: { C: MgForm, wide: true },
  snap: { C: SnapForm },
  gvr: { C: GvrForm },
  walk: { C: WalkForm },
  walkNew: { C: WalkNewForm },
  walkSend: { C: WalkSendForm },
  walkAi: { C: WalkAiForm, wide: true },
  cc: { C: CcForm },
  cw: { C: CwForm },
  cwMan: { C: CwManForm },
  bookingFile: { C: BookingFile },
  ihImport: { C: IhImportForm, wide: true },
  ihEdit: { C: IhEditForm },
  sopr: { C: SoprForm, wide: true },
  sop: { C: SopForm },
  doc: { C: DocForm },
  aiDoc: { C: AiDocForm },
  cmp: { C: CmpForm },
  ci: { C: CiForm, wide: true },
  ki: { C: KiForm, wide: true },
  inc: { C: IncForm },
  lf: { C: LfForm },
  wo: { C: WoForm },
  sched: { C: SchedForm },
  plan: { C: PlanForm },
  mt: { C: MtForm },
  gw: { C: GwForm },
  rd: { C: RdForm },
  mr: { C: MrForm },
  pub: { C: PubForm },
  sup: { C: SupForm },
  supEval: { C: SupEval },
  pendingWrites: { C: PendingWrites },
  more: { C: MoreSheet },
  setup: { C: SetupWizard },
  editor: { C: Editor },
  exportMenu: { C: ExportMenu },
  auditPreview: { C: AuditPreview, wide: true },
  recreate: { C: RecreateGuide },
  survey: { C: SurveyView },
  finishRound: { C: FinishRound },
  vid: { C: VidPlay },
  aiLog: { C: AiLog },
};

declare global {
  interface Window { __hqiModal?: { open(name: string, props?: object): void; close(): boolean } }
}

export function installModals() {
  window.__hqiModal = {
    open(name, props = {}) {
      const d = DIALOGS[name];
      if (!d) throw new Error(`[react] no dialog «${name}»`);
      openModal(<d.C {...props} />, { wide: d.wide });
    },
    close: closeReactModal,
  };
}
