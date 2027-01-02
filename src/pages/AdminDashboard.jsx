import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Building2,
  FileText,
  Handshake,
  Wrench,
  Loader2,
  Plus,
  Search,
  ChevronDown,
  Eye,
  Pencil,
  UserCheck,
  Send,
  UserX,
  KeyRound,
  Trash2,
  X,
  Copy,
  CheckCircle2,
  Filter,
  RotateCcw,
  Download,
  Banknote,
  TrendingUp,
  Award,
  MapPin,
  Camera,
  Clock3
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import DashboardWelcome from "../components/DashboardWelcome";
import ApplicationForwardHistory from "../components/ApplicationForwardHistory";
import PartnerDetailsModal from "../components/PartnerDetailsModal";
import PartnerCreateModal from "../components/PartnerCreateModal";
import PartnerReferralPicker from "../components/PartnerReferralPicker";
import SubmissionCreateModal from "../components/SubmissionCreateModal";
import EmployeeProfile from "../components/EmployeeProfile";
import ProfileIdentityCard from "../components/ProfileIdentityCard";
import EmployeeCertificate from "../components/EmployeeCertificate";
import LeaveRequests from "../components/LeaveRequests";
import EmployeeExitRequests from "../components/EmployeeExitRequests";
import EmployeeTerminations from "../components/EmployeeTerminations";
import { APPLICATION_STATUSES, APPLICATION_UPDATE_STATUSES, EMPLOYEE_WIDE_APPLICATION_STATUS_VALUES, applicationStatusLabel, getApplicationUpdateStatusOptions, normalizeApplicationStatusPermissionValues } from "../constants/applicationStatuses";
import { INSTALLATION_STATUSES } from "../constants/installationStatuses";
import { useAuth } from "../contexts/AuthContext";
import {
  getDashboardStats,
  getEmployeeStats,
  getRecentActivity,
  clearRecentActivity,
  getBranchStats,
  listApplications,
  listInstallations,
  getInstallation,
  updateInstallation,
  updateInstallationStatus,
  uploadFilesToS3,
  listUsers,
  listBranches,
  createEmployee,
  updateEmployee,
  resetEmployeePassword,
  setUserStatus,
  createBranch,
  updateBranch,
  listBranchPayments,
  addBranchPayment,
  deleteBranchPayment,
  listBranchFleet,
  addBranchFleetItem,
  deleteBranchFleetItem,
  apiFetch,
  downloadApplicationPdf,
  resetPartnerPassword,
  downloadCsvExport,
  generateEmployeeSalarySlip,
  publishEmployeeSalarySlip,
  getSalaryEmployees,
  getSalaryHistory,
  markEmployeeSalaryPaid,
  getSalaryAttendancePreview,
  getEmployeeSalaryAdvances,
  getEmployeeSalaryHistory,
  getEmployeeSalaryChanges,
  applyEmployeeSalaryChange,
  createEmployeeSalaryAdvance,
  getMySalaryAdvances,
  getMySalarySlips,
  downloadSalarySlip,
  listCommissionPayouts,
  createManualCommissionPayout,
  updateCommissionPayout,
  deleteCommissionPayout,
  updateCommissionPayoutStatus,
  recordCommissionPayoutPayment,
  addCommissionPayoutFollowup,
  completeCommissionPayoutFollowup,
  sendPartnerLOL,
  attendancePhotoHref,
  getAttendanceRegister,
  listOwnerTrash,
  restoreOwnerTrash,
  moveOwnerRecordToTrash,
  getApplicationStatusConfig,
  createApplicationCustomStatus,
  createApplicationStatusRole
} from "../services/api";
import { hasActionPermission } from "../utils/permissions";
import { isHrEmployee, isTejashHrEmployee } from "../utils/employeeRoles";
import { formatApplicationLocation } from "../utils/applicationLocation";
import { SERVICE_LOCATIONS, PARTNER_LOCATIONS, locationLabel, partnerLocationLabel } from "../constants/serviceLocations";
import AttendanceDashboard from "./AttendanceDashboard";

const TECHNICAL_APPLICATION_STATUS_VALUES = ["technical_installation_pending", "technical_installation_half_work_done", "technical_installation_completed"];
const LOAN_DISBURSED_PERMISSION_STATUSES = [
  "loan_disbursed_successfully_phase_1",
  "loan_disbursed_phase_2",
  "customer_full_loan_amount_disbursed",
];
const EMPLOYEE_APPLICATION_STATUS_OPTIONS = [...new Map([
  ...APPLICATION_UPDATE_STATUSES,
  ...APPLICATION_STATUSES.filter((status) => TECHNICAL_APPLICATION_STATUS_VALUES.includes(status.value)),
].filter((status) => !LOAN_DISBURSED_PERMISSION_STATUSES.includes(status.value))
  .map((status) => [status.value, status])).values()];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const permissions = user?.permissions || ["applications"];
  const isHr = isHrEmployee(user);
  const initialEmployeeTab = ["applications", "installations", "employees", "partners", "branches", "submissions"].find((item) => permissions.includes(item));
  const tab = searchParams.get("section") || (user?.role === "owner" ? "overview" : initialEmployeeTab || (isHr ? "employees" : "no-access"));
  const requiredModule = tab === "application-forward-history" || tab.startsWith("applications") ? "applications" : tab.startsWith("installations") ? "installations" : tab;
  const hasAccess = user?.role === "owner" || (isHr && tab !== "owner-trash") || (tab === "owner-trash" && isTejashHrEmployee(user))
    || (tab === "employee-profile" && user?.role === "employee")
    || (tab === "emp-attendance" && isHr)
    || (tab === "employees" && isHr)
    || ((requiredModule === "applications" || requiredModule === "installations")
      ? hasActionPermission(user, requiredModule, "view")
      : ((tab === "salary-slips" || tab === "leave-requests" || tab === "exit-requests" || tab === "attendance") && user?.role === "employee")
        || (tab === "salary-management" && (user?.role === "owner" || isHr))
        || permissions.includes(requiredModule));

  const handleSectionChange = (section) => {
    setSearchParams({ section }, { replace: true });
  };

  return (
    <DashboardLayout
      activeSection={tab === "application-forward-history" ? "applications" : tab === "salary-history" ? "salary-management" : tab}
      onSectionChange={handleSectionChange}
    >
      {!hasAccess || (tab === "overview" && user?.role !== "owner" && !isHr) ? <div className="rounded-2xl border border-navy/10 bg-white p-8 text-center text-muted">The owner has not granted you access to any dashboard sections yet.</div> : null}
      {hasAccess && tab === "overview" && <OverviewTab />}
      {hasAccess && tab === "employee-profile" && user?.role === "employee" && <EmployeeProfile />}
      {hasAccess && tab === "applications" && <ApplicationsTab />}
      {hasAccess && tab.startsWith("applications-") && <ApplicationsTab initialLocation={tab.slice("applications-".length)} />}
      {hasAccess && tab === "application-forward-history" && <ApplicationForwardHistory onBack={() => handleSectionChange(searchParams.get("historyReturn") || "applications")} />}
      {hasAccess && tab.startsWith("installations") && <InstallationsTab location={tab.startsWith("installations-") ? tab.slice("installations-".length) : ""} />}
      {hasAccess && tab === "employees" && <EmployeesTab />}
      {hasAccess && tab === "salary-slips" && user?.role === "employee" && <div className="space-y-5"><EmployeeAdvanceHistory /><EmployeeSalarySlipsTab /></div>}
      {hasAccess && tab === "salary-management" && (user?.role === "owner" || isHr) && <SalaryManagementTab onOpenHistory={() => handleSectionChange("salary-history")} />}
      {hasAccess && tab === "salary-history" && (user?.role === "owner" || isHr) && <SalaryHistoryPage onBack={() => handleSectionChange("salary-management")} />}
      {hasAccess && tab === "commission-payouts" && (user?.role === "owner" || isHr) && <CommissionPayoutsTab canRecordPayment={user?.role === "owner" || isHr} canManagePayouts={user?.role === "owner"} recordedBy={user?.name} recorderRole={user?.role === "owner" ? "Owner" : "HR"} />}
      {hasAccess && tab === "leave-requests" && ["owner", "employee"].includes(user?.role) && <LeaveRequests />}
      {hasAccess && tab === "exit-requests" && ["owner", "employee"].includes(user?.role) && <EmployeeExitRequests />}
      {hasAccess && tab === "employee-terminations" && (user?.role === "owner" || isHr) && <EmployeeTerminations />}
      {hasAccess && tab === "attendance" && ["owner", "employee"].includes(user?.role) && <AttendanceDashboard isManager={user?.role === "owner"} />}
      {hasAccess && tab === "emp-attendance" && (user?.role === "owner" || isHr) && <AttendanceDashboard isManager />}
      {hasAccess && tab === "partners" && <PartnersTab />}
      {hasAccess && tab === "branches" && <BranchesTab />}
      {hasAccess && tab === "submissions" && <OtherTab />}
      {hasAccess && tab === "owner-trash" && (user?.role === "owner" || isTejashHrEmployee(user)) && <OwnerTrashTab />}
    </DashboardLayout>
  );
}

/* ── Overview ─────────────────────────────────────── */

function OwnerTrashButton({ type, id }) {
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    if (!window.confirm("Move this record to Trash? You can restore it later from Trash / Restore.")) return;
    setBusy(true);
    try {
      await moveOwnerRecordToTrash(type, id);
      window.location.reload();
    } catch (err) {
      alert(err.message || "Could not move this record to trash.");
      setBusy(false);
    }
  };
  return <button type="button" disabled={busy} onClick={remove} title="Move to Trash" aria-label="Move to Trash" className="ml-2 inline-flex items-center gap-1 rounded bg-red-50 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"><Trash2 size={13}/>{busy ? "Moving..." : "Delete"}</button>;
}

function OwnerTrashTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await listOwnerTrash();
      setItems(response.data?.items || []);
    } catch (err) {
      setError(err.message || "Could not load deleted records.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);
  const restore = async (item) => {
    const key = `${item.entity_type}:${item.entity_id}`;
    setBusyKey(key);
    try {
      await restoreOwnerTrash(item.entity_type, item.entity_id);
      await load();
    } catch (err) {
      setError(err.message || "Could not restore this record.");
    } finally {
      setBusyKey("");
    }
  };
  return <section className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 p-5">
      <div><h2 className="font-bold text-navy">Trash / Restore</h2><p className="mt-1 text-xs text-muted">Restore records removed from the owner dashboard.</p></div>
      <button onClick={load} className="rounded-full border border-navy/15 px-4 py-2 text-xs font-bold text-navy">Refresh</button>
    </div>
    {error && <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <p className="p-6 text-sm text-muted">Loading trash...</p> : items.length === 0 ? <p className="p-6 text-sm text-muted">Trash is empty.</p> : <div className="divide-y divide-navy/5">
      {items.map((item) => {
        const key = `${item.entity_type}:${item.entity_id}`;
        return <div key={key} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div><p className="font-semibold text-navy">{item.record_name}</p><p className="mt-1 text-xs text-muted">{item.entity_label} · Deleted {new Date(item.deleted_at).toLocaleString("en-IN")}</p></div>
          <button disabled={busyKey === key} onClick={() => restore(item)} className="inline-flex items-center gap-2 rounded-full bg-amber px-4 py-2 text-xs font-bold text-navy disabled:opacity-50"><RotateCcw size={14}/>{busyKey === key ? "Restoring..." : "Restore"}</button>
        </div>;
      })}
    </div>}
  </section>;
}

function EmployeeAdvanceHistory() {
  const [history, setHistory] = useState({ advances: [], deductions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    getMySalaryAdvances()
      .then((response) => setHistory({ advances: response.data?.advances || [], deductions: response.data?.deductions || [] }))
      .catch((err) => setError(err.message || "Could not load advance history."))
      .finally(() => setLoading(false));
  }, []);

  const money = (amount) => `Rs. ${Number(amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const recordedAdvances = history.advances.filter((advance) => advance.status !== "cancelled");
  const totalTaken = recordedAdvances.reduce((sum, advance) => sum + Number(advance.total_amount || 0), 0);
  const totalRecovered = recordedAdvances.reduce((sum, advance) => sum + Number(advance.recovered_amount || 0), 0);
  const totalBalance = recordedAdvances.reduce((sum, advance) => sum + Math.max(0, Number(advance.total_amount || 0) - Number(advance.recovered_amount || 0)), 0);
  const advanceCount = recordedAdvances.length;

  return <section className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
    <div className="flex items-center gap-2 border-b border-navy/10 px-5 py-4"><Banknote size={18} className="text-amber"/><h2 className="font-bold text-navy">My Advance History</h2></div>
    {loading ? <div className="flex justify-center p-8"><Loader2 className="animate-spin text-amber"/></div>
      : error ? <p className="p-5 text-sm text-red-600">{error}</p>
      : <div className="p-5">
        {recordedAdvances.length > 0 && <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Advance entries</p><p className="mt-1 font-bold text-navy">{advanceCount}</p></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Total advance taken</p><p className="mt-1 font-bold text-navy">{money(totalTaken)}</p></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Deducted from salary</p><p className="mt-1 font-bold text-navy">{money(totalRecovered)}</p></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Remaining balance</p><p className="mt-1 font-bold text-navy">{money(totalBalance)}</p></div>
        </div>}
        {history.advances.length === 0 && history.deductions.length === 0
          ? <p className="text-sm text-muted">No advances or advance deductions have been recorded.</p>
          : <>
            {history.advances.length > 0 && <div className="divide-y divide-navy/5">{history.advances.map((advance) => <article key={advance.id} className="py-3 text-sm first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-navy">Advance taken: {money(advance.total_amount)}</strong><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-navy">{advance.status === "paid" ? "Paid" : advance.status === "cancelled" ? "Cancelled" : "Active"}</span></div>
              <p className="mt-1 text-xs text-muted">Advance paid on: {advance.paid_date ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${String(advance.paid_date).slice(0, 10)}T00:00:00Z`)) : "Date not recorded"} · Deducted from salary: {money(advance.recovered_amount)} · Remaining: {money(Math.max(0, Number(advance.total_amount || 0) - Number(advance.recovered_amount || 0)))} · Monthly installment: {money(advance.monthly_installment)}</p>
              {advance.note && <p className="mt-1 text-xs text-muted">Note: {advance.note}</p>}
            </article>)}</div>}
            {history.deductions.length > 0 && <div className="mt-5 border-t border-navy/10 pt-4"><h3 className="mb-2 text-sm font-bold text-navy">Published salary deductions</h3><div className="divide-y divide-navy/5">{history.deductions.map((deduction) => <div key={`${deduction.pay_year}-${deduction.pay_month}`} className="flex flex-wrap justify-between gap-2 py-2 text-xs"><strong className="text-navy">{new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(deduction.pay_year, deduction.pay_month - 1, 1))}</strong><span className="text-muted">Advance: {money(deduction.advance_recovery)} · Any Other Advance: {money(deduction.other_advance)}</span></div>)}</div></div>}
          </>}
      </div>}
  </section>;
}

function EmployeeSalarySlipsTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    getMySalarySlips()
      .then((response) => setItems(response.data?.items || []))
      .catch((err) => setError(err.message || "Could not load salary slips."))
      .finally(() => setLoading(false));
  }, []);

  return <section className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
    <div className="flex items-center gap-2 border-b border-navy/10 px-5 py-4"><Banknote size={18} className="text-amber"/><h2 className="font-bold text-navy">My Salary Slips</h2></div>
    {loading ? <div className="flex justify-center p-8"><Loader2 className="animate-spin text-amber"/></div>
      : error ? <p className="p-5 text-sm text-red-600">{error}</p>
      : items.length === 0 ? <p className="p-5 text-sm text-muted">No salary slips have been generated for you yet.</p>
      : <div className="divide-y divide-navy/5">{items.map((slip) => <div key={slip.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div><p className="font-semibold text-navy">{new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(Number(slip.pay_year), Number(slip.pay_month) - 1, 1))}</p><p className="mt-1 text-xs text-muted">Net salary: ₹{Number(slip.net_salary || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${Number(slip.is_paid) ? "bg-emerald-50 text-emerald-700" : "bg-amber-soft text-amber-800"}`}>{Number(slip.is_paid) ? "Paid" : "Published · awaiting payment"}{slip.paid_at ? ` · ${new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(slip.paid_at))}` : ""}</span>
        <button onClick={() => downloadSalarySlip(slip.id, slip.employee_name, slip.pay_month, slip.pay_year).catch((err) => alert(err.message))} className="inline-flex items-center gap-2 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy-light"><Download size={14}/>Download PDF</button>
      </div>)}</div>}
  </section>;
}

function SalaryHistoryPage({ onBack }) {
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-white px-5 py-4">
      <div><h1 className="font-bold text-navy">Salary history</h1><p className="mt-1 text-xs text-muted">Review salary slips, payment status, and payment dates.</p></div>
      <button type="button" onClick={onBack} className="rounded-full border border-navy/15 px-4 py-2 text-xs font-bold text-navy">Back to Salary Management</button>
    </div>
    <SalaryPaymentHistory />
  </div>;
}

function SalaryPaymentHistory() {
  const pageSize = 8;
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    getSalaryHistory()
      .then((response) => { if (active) setItems(response.data?.items || []); })
      .catch((err) => { if (active) setError(err.message || "Could not load salary payment history."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const markPaid = async (slip) => {
    const period = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(Number(slip.pay_year), Number(slip.pay_month) - 1, 1));
    if (!window.confirm(`Confirm that Rs. ${Number(slip.net_salary || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })} salary for ${period} has been transferred to ${slip.employee_name}?`)) return;
    setSavingId(slip.id);
    setError("");
    try {
      const response = await markEmployeeSalaryPaid(slip.id);
      setItems((current) => current.map((item) => item.id === slip.id ? { ...item, ...response.data } : item));
    } catch (err) {
      setError(err.message || "Could not update salary payment status.");
    } finally {
      setSavingId(null);
    }
  };
  const term = search.trim().toLowerCase();
  const filtered = items.filter((item) => [item.employee_name, item.user_id, item.pay_month, item.pay_year].some((value) => String(value || "").toLowerCase().includes(term)));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return <section id="salary-payment-history" className="mt-5 overflow-hidden rounded-2xl border border-navy/10 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 px-5 py-4"><div><h2 className="font-bold text-navy">Salary payment history</h2><p className="mt-1 text-xs text-muted">Review monthly slips and mark payment after the salary transfer is complete.</p></div><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search employee or month" className="rounded-lg border border-navy/15 px-3 py-2 text-sm"/></div>
    {loading ? <div className="flex justify-center p-8"><Loader2 className="animate-spin text-amber"/></div> : error && !items.length ? <p className="p-5 text-sm text-red-600">{error}</p> : !filtered.length ? <p className="p-5 text-sm text-muted">No salary history found.</p> : <>
      {error && <p className="px-5 pt-4 text-sm text-red-600">{error}</p>}
      <div className="divide-y divide-navy/5">{visibleItems.map((slip) => {
        const period = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(Number(slip.pay_year), Number(slip.pay_month) - 1, 1));
        const published = Number(slip.is_published) === 1;
        const paid = Number(slip.is_paid) === 1;
        return <article key={slip.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="min-w-[220px]"><p className="font-semibold text-navy">{slip.employee_name} <span className="font-mono text-xs text-muted">· {slip.user_id}</span></p><p className="mt-1 text-xs text-muted">{period} · Net salary: Rs. {Number(slip.net_salary || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-navy">{published ? "Published" : "Draft"}</span><span className={`rounded-full px-3 py-1 text-xs font-bold ${paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-soft text-amber-800"}`}>{paid ? "Paid" : published ? "Payment pending" : "Not paid"}</span>{paid && slip.paid_at && <span className="text-xs text-muted">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(slip.paid_at))}</span>}{published && !paid && <button type="button" disabled={savingId === slip.id} onClick={() => markPaid(slip)} className="rounded-full bg-amber px-4 py-2 text-xs font-bold text-navy disabled:opacity-50">{savingId === slip.id ? "Saving..." : "Mark as paid"}</button>}</div>
        </article>;
      })}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 px-5 py-4"><p className="text-xs text-muted">Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0} to {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} salary records</p><div className="flex gap-2"><button type="button" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-full border border-navy/15 px-4 py-2 text-xs font-bold text-navy disabled:cursor-not-allowed disabled:opacity-40">Previous</button><span className="self-center text-xs text-muted">Page {currentPage} of {totalPages}</span><button type="button" disabled={currentPage >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="rounded-full bg-navy px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Next</button></div></div>
    </>}
  </section>;
}

const attendanceDateTimeLabel = (value) => value
  ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium", hourCycle: "h23" }).format(new Date(value))
  : "—";
const salaryHistoryDateLabel = (value) => value
  ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
  : "Date not recorded";
const salaryMoney = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function SalaryManagementTab({ onOpenHistory }) {
  const employeePageSize = 8;
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [changeEmployee, setChangeEmployee] = useState(null);
  const [historyEmployee, setHistoryEmployee] = useState(null);
  const [search, setSearch] = useState("");
  const [employeePage, setEmployeePage] = useState(1);
  const [salaryPeriod, setSalaryPeriod] = useState(() => ({ month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()) }));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getSalaryEmployees(salaryPeriod);
      setEmployees(response.data?.items || []);
    } catch (err) {
      setError(err.message || "Could not load employees for salary management.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    let active = true;
    getSalaryEmployees(salaryPeriod)
      .then((response) => { if (active) setEmployees(response.data?.items || []); })
      .catch((err) => { if (active) setError(err.message || "Could not load employees for salary management."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [salaryPeriod]);
  const term = search.trim().toLowerCase();
  const filtered = employees.filter((employee) => [employee.name, employee.user_id, employee.email, employee.department, employee.designation, employee.branch_name]
    .some((value) => String(value || "").toLowerCase().includes(term)));
  const totalEmployeePages = Math.max(1, Math.ceil(filtered.length / employeePageSize));
  const currentEmployeePage = Math.min(employeePage, totalEmployeePages);
  const visibleEmployees = filtered.slice((currentEmployeePage - 1) * employeePageSize, currentEmployeePage * employeePageSize);
  return <>
  <section className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 px-5 py-4"><div><h2 className="font-bold text-navy">Employee Salary Management</h2><p className="mt-1 text-xs text-muted">Prepare and publish salary slips for the selected month.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={onOpenHistory} className="rounded-full bg-navy px-4 py-2 text-xs font-bold text-white">Salary history</button><input type="month" value={`${salaryPeriod.year}-${salaryPeriod.month.padStart(2, "0")}`} onChange={(event) => { const [year, month] = event.target.value.split("-"); setSalaryPeriod({ year, month: String(Number(month)) }); setEmployeePage(1); }} className="rounded-lg border border-navy/15 px-3 py-2 text-sm"/><input value={search} onChange={(event) => { setSearch(event.target.value); setEmployeePage(1); }} placeholder="Search employees" className="rounded-lg border border-navy/15 px-3 py-2 text-sm"/><button onClick={load} className="rounded-full border border-navy/15 px-4 py-2 text-xs font-bold text-navy">Refresh</button></div></div>
    {loading ? <div className="flex justify-center p-8"><Loader2 className="animate-spin text-amber"/></div> : error ? <p className="p-5 text-sm text-red-600">{error}</p> : !filtered.length ? <p className="p-5 text-sm text-muted">No active employees match your search.</p> : <>
      <div className="divide-y divide-navy/5">{visibleEmployees.map((employee) => <div key={employee.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold text-navy">{employee.name} <span className="font-mono text-xs text-muted">{employee.user_id}</span></p><p className="mt-1 text-xs text-muted">{employee.designation || "Employee"} | {employee.department || "No department"} | {employee.branch_name || "No branch"}</p><p className="mt-1 text-xs text-muted">Current monthly gross: <strong className="text-navy">{salaryMoney(employee.gross_salary || employee.joining_gross_salary)}</strong></p><p className="mt-1 text-xs text-muted">Last salary paid: <strong className="text-navy">{employee.last_salary_paid_at ? `${salaryHistoryDateLabel(employee.last_salary_paid_at)} · ${salaryMoney(employee.last_salary_net)}${employee.last_salary_period ? ` (${employee.last_salary_period})` : ""}` : "No salary payment recorded"}</strong></p><p className="mt-1 text-xs text-muted">Last advance: <strong className="text-navy">{employee.last_advance_amount != null ? `${salaryMoney(employee.last_advance_amount)} · ${salaryHistoryDateLabel(employee.last_advance_paid_date)}` : "No advance recorded"}</strong> · Outstanding: <strong className="text-navy">{salaryMoney(employee.advance_outstanding)}</strong></p></div><div className="flex flex-wrap gap-2"><button onClick={() => setChangeEmployee({ ...employee, changeType: 'increment' })} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800"><TrendingUp size={14}/>Salary increment</button><button onClick={() => setChangeEmployee({ ...employee, changeType: 'promotion' })} className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-4 py-2 text-xs font-bold text-violet-800"><Award size={14}/>Promotion</button><button onClick={() => setHistoryEmployee(employee)} className="inline-flex items-center gap-1.5 rounded-full border border-navy/15 px-4 py-2 text-xs font-bold text-navy"><Clock3 size={14}/>Full record</button><button onClick={() => setSelectedEmployee(employee)} className="inline-flex items-center gap-1.5 rounded-full border border-navy/15 px-4 py-2 text-xs font-bold text-navy"><Banknote size={14}/>Advance</button><button onClick={() => setSelectedEmployee({ ...employee, openSalarySlip: true })} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-4 py-2 text-xs font-bold text-navy"><Banknote size={14}/>Generate salary</button></div></div>)}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 px-5 py-4"><p className="text-xs text-muted">Showing {(currentEmployeePage - 1) * employeePageSize + 1} to {Math.min(currentEmployeePage * employeePageSize, filtered.length)} of {filtered.length} employees</p><div className="flex gap-2"><button type="button" disabled={currentEmployeePage <= 1} onClick={() => setEmployeePage((page) => Math.max(1, page - 1))} className="rounded-full border border-navy/15 px-4 py-2 text-xs font-bold text-navy disabled:cursor-not-allowed disabled:opacity-40">Previous</button><span className="self-center text-xs text-muted">Page {currentEmployeePage} of {totalEmployeePages}</span><button type="button" disabled={currentEmployeePage >= totalEmployeePages} onClick={() => setEmployeePage((page) => Math.min(totalEmployeePages, page + 1))} className="rounded-full bg-navy px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Next</button></div></div>
    </>}
    {selectedEmployee && !selectedEmployee.openSalarySlip && <SalaryAdvanceModal key={`advance-${selectedEmployee.id}`} employee={selectedEmployee} onClose={() => setSelectedEmployee(null)} onSaved={() => { setSelectedEmployee(null); load(); }}/>}
    {changeEmployee && <SalaryChangeModal key={"change-" + changeEmployee.id + "-" + changeEmployee.changeType} employee={changeEmployee} onClose={() => setChangeEmployee(null)} onSaved={() => { setChangeEmployee(null); load(); }}/>}
    {historyEmployee && <EmployeeSalaryRecordModal key={`salary-record-${historyEmployee.id}`} employee={historyEmployee} onClose={() => setHistoryEmployee(null)}/>}
    {selectedEmployee?.openSalarySlip && <SalarySlipModal key={`slip-${selectedEmployee.id}`} employee={{ ...selectedEmployee, month: Number(salaryPeriod.month), year: Number(salaryPeriod.year) }} onClose={() => setSelectedEmployee(null)} onGenerate={generateEmployeeSalarySlip}/>}
  </section>
  </>;
}

function SalaryChangeModal({ employee, onClose, onSaved }) {
  const changeType = employee.changeType;
  const currentGross = Number(employee.gross_salary || employee.joining_gross_salary || 0);
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
  const [amountMode, setAmountMode] = useState("percent");
  const [amount, setAmount] = useState("");
  const [adjustSalary, setAdjustSalary] = useState(false);
  const [promotionSalary, setPromotionSalary] = useState(String(currentGross || ""));
  const [form, setForm] = useState({
    effectiveDate: today,
    designation: employee.designation || "",
    department: employee.department || "",
    reason: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inputClass = "mt-1 block w-full rounded-xl border border-navy/15 bg-white px-3.5 py-3 text-sm text-navy outline-none focus:border-amber focus:ring-2 focus:ring-amber/20";
  const incrementValue = Number(amount || 0);
  const newIncrementGross = Math.round((currentGross + (amountMode === "percent" ? currentGross * incrementValue / 100 : incrementValue)) * 100) / 100;

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await applyEmployeeSalaryChange(employee.id, {
        changeType,
        effectiveDate: form.effectiveDate,
        reason: form.reason.trim(),
        newGrossSalary: changeType === "increment" ? newIncrementGross : (adjustSalary ? Number(promotionSalary) : currentGross),
        designation: form.designation.trim(),
        department: form.department.trim(),
      });
      onSaved();
    } catch (err) {
      setError(err.message || "Could not apply this employee change.");
    } finally {
      setSaving(false);
    }
  };

  return <div className="fixed inset-0 z-[90] grid place-items-center bg-navy/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="salary-change-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
      <header className={`flex items-start justify-between gap-4 border-b border-navy/10 p-6 ${changeType === "increment" ? "bg-emerald-50/70" : "bg-violet-50/70"}`}>
        <div className="flex items-center gap-3">
          <span className={`grid h-12 w-12 place-items-center rounded-2xl ${changeType === "increment" ? "bg-emerald-100 text-emerald-700" : "bg-violet-100 text-violet-700"}`}>
            {changeType === "increment" ? <TrendingUp size={23}/> : <Award size={23}/>}
          </span>
          <div><h2 id="salary-change-title" className="text-xl font-black text-navy">{changeType === "increment" ? "Apply salary increment" : "Apply promotion"}</h2><p className="mt-1 text-sm text-muted">{employee.name} · {employee.user_id}</p></div>
        </div>
        <button type="button" onClick={onClose} className="rounded-full border border-navy/15 bg-white px-3 py-1.5 text-sm font-bold text-navy">Close</button>
      </header>
      <form onSubmit={submit} className="space-y-5 p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-navy/10 bg-slate-50 p-4"><p className="text-xs font-semibold text-muted">Current designation</p><p className="mt-1 font-bold text-navy">{employee.designation || "Not set"}</p></div>
          <div className="rounded-2xl border border-navy/10 bg-slate-50 p-4"><p className="text-xs font-semibold text-muted">Current monthly gross salary</p><p className="mt-1 font-bold text-navy">{salaryMoney(currentGross)}</p></div>
        </div>
        <div className="rounded-xl border border-navy/10 bg-slate-50 px-4 py-3"><p className="text-xs font-bold text-muted">Effective from</p><p className="mt-1 text-sm font-bold text-navy">Today · {new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "long" }).format(new Date(`${today}T00:00:00.000Z`))}</p></div>

        {changeType === "increment" ? <>
          <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
            <label className="text-xs font-bold text-navy/75">Increment type<select value={amountMode} onChange={(event) => { setAmountMode(event.target.value); setAmount(""); }} className={inputClass}><option value="percent">Percentage (%)</option><option value="fixed">Fixed amount (Rs.)</option></select></label>
            <label className="text-xs font-bold text-navy/75">{amountMode === "percent" ? "Increment percentage" : "Increment amount (Rs.)"}<input required type="number" min="0.01" max={amountMode === "percent" ? "1000" : "9999999999"} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className={inputClass} placeholder={amountMode === "percent" ? "e.g. 10" : "e.g. 3000"}/></label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><span className="text-sm font-semibold text-emerald-900">New monthly gross salary</span><strong className="text-lg font-black text-emerald-800">{salaryMoney(newIncrementGross)}</strong></div>
        </> : <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-navy/75">New designation<input required maxLength="120" value={form.designation} onChange={(event) => setForm({ ...form, designation: event.target.value })} className={inputClass} placeholder="e.g. Senior Sales Executive"/></label>
            <label className="text-xs font-bold text-navy/75">Department<input maxLength="120" value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} className={inputClass} placeholder="Department (optional)"/></label>
          </div>
          <label className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 text-sm text-navy"><input type="checkbox" checked={adjustSalary} onChange={(event) => setAdjustSalary(event.target.checked)} className="mt-0.5 h-4 w-4 accent-violet-700"/><span><strong>Also revise salary</strong><span className="mt-1 block text-xs text-muted">Leave unchecked to promote with the existing salary.</span></span></label>
          {adjustSalary && <label className="block text-xs font-bold text-navy/75">New monthly gross salary (Rs.)<input required type="number" min="0.01" max="9999999999" step="0.01" value={promotionSalary} onChange={(event) => setPromotionSalary(event.target.value)} className={inputClass}/></label>}
        </>}

        <label className="block text-xs font-bold text-navy/75">Reason / notes<textarea required maxLength={500} rows={3} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} className={inputClass} placeholder={changeType === "increment" ? "Performance, annual review, etc." : "Promotion reason or approval reference"}/></label>
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">This change takes effect today, updates the employee's salary profile and designation, and is used for salary slips generated from now on. Existing salary slips remain unchanged. The action is saved in the employee's salary change record.</p>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2"><button type="button" onClick={onClose} className="rounded-full border border-navy/15 px-5 py-2.5 text-sm font-bold text-navy">Cancel</button><button type="submit" disabled={saving || currentGross <= 0 || (changeType === "increment" && newIncrementGross <= currentGross)} className={`rounded-full px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 ${changeType === "increment" ? "bg-emerald-700" : "bg-violet-700"}`}>{saving ? "Applying..." : changeType === "increment" ? "Apply increment" : "Apply promotion"}</button></div>
      </form>
    </section>
  </div>;
}

function SalaryAdvanceModal({ employee, onClose, onSaved, historyOnly = false }) {
  const now = new Date();
  const [form, setForm] = useState({ totalAmount: "", monthlyInstallment: "", paidDate: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`, firstRecoveryMonth: String(now.getMonth() + 1), firstRecoveryYear: String(now.getFullYear()), note: "" });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { getEmployeeSalaryAdvances(employee.id).then((response) => setItems(response.data?.items || [])).catch((err) => setError(err.message || "Could not load advances.")).finally(() => setLoading(false)); }, [employee.id]);
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await createEmployeeSalaryAdvance(employee.id, { ...form, totalAmount: Number(form.totalAmount), monthlyInstallment: Number(form.monthlyInstallment), firstRecoveryMonth: Number(form.firstRecoveryMonth), firstRecoveryYear: Number(form.firstRecoveryYear) });
      onSaved();
    } catch (err) { setError(err.message || "Could not record salary advance."); }
    finally { setSaving(false); }
  };
  const input = "mt-1 block w-full rounded-lg border border-navy/15 px-3 py-2.5 text-sm text-navy";
  return <div className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4" onClick={onClose}><section onClick={(event) => event.stopPropagation()} className="max-h-[92vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"><header className="flex justify-between gap-4"><div><h2 className="text-lg font-bold text-navy">{historyOnly ? "Employee advance history" : "Employee salary advance"}</h2><p className="mt-1 text-sm text-muted">{employee.name} · {employee.user_id}</p></div><button onClick={onClose} className="rounded-lg p-1 text-muted" aria-label="Close"><X size={20}/></button></header>
    {!historyOnly && <form onSubmit={submit} className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-muted">Advance amount (Rs.)<input required type="number" min="0.01" step="0.01" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} className={input}/></label><label className="text-xs font-semibold text-muted">Advance paid date<input required type="date" value={form.paidDate} onChange={(e) => setForm({ ...form, paidDate: e.target.value })} className={input}/></label><label className="text-xs font-semibold text-muted">Monthly recovery (Rs.)<input required type="number" min="0.01" step="0.01" value={form.monthlyInstallment} onChange={(e) => setForm({ ...form, monthlyInstallment: e.target.value })} className={input}/></label><label className="text-xs font-semibold text-muted sm:col-span-2">First recovery month<input required type="month" value={`${form.firstRecoveryYear}-${form.firstRecoveryMonth.padStart(2, "0")}`} onChange={(e) => { const [year, month] = e.target.value.split("-"); setForm({ ...form, firstRecoveryYear: year, firstRecoveryMonth: String(Number(month)) }); }} className={input}/></label><label className="text-xs font-semibold text-muted sm:col-span-2">Note (optional)<input maxLength="500" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={input}/></label></div>{error && <p className="text-sm text-red-600">{error}</p>}<div className="text-right"><button disabled={saving} className="rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-navy disabled:opacity-50">{saving ? "Saving..." : "Record advance"}</button></div></form>}
    <div><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-navy">Advance history</h3>{!loading && items.length > 0 && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-navy">{items.length} advance{items.length === 1 ? "" : "s"} · Total Rs. {items.reduce((sum, item) => sum + Number(item.total_amount || 0), 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>}</div>{loading ? <p className="py-4 text-sm text-muted">Loading...</p> : !items.length ? <p className="py-4 text-sm text-muted">No advances recorded.</p> : <div className="mt-2 divide-y divide-navy/5">{items.map((item) => <article key={item.id} className="py-3 text-sm"><div className="flex justify-between gap-3"><strong>{item.status === "active" ? "Active" : item.status === "paid" ? "Paid" : "Cancelled"}</strong><strong>Rs. {Number(item.total_amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></div><p className="mt-1 text-xs text-muted">Advance paid on {item.paid_date ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${String(item.paid_date).slice(0, 10)}T00:00:00Z`)) : "date not recorded"} · Recovered Rs. {Number(item.recovered_amount).toFixed(2)} · Balance Rs. {(Number(item.total_amount) - Number(item.recovered_amount)).toFixed(2)} · Rs. {Number(item.monthly_installment).toFixed(2)} per month from {new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(Number(item.first_recovery_year), Number(item.first_recovery_month) - 1, 1))}</p>{item.note && <p className="mt-1 text-xs text-muted">{item.note}</p>}</article>)}</div>}</div></section></div>;
}

function EmployeeSalaryRecordModal({ employee, onClose }) {
  const [record, setRecord] = useState({ salaries: [], advances: [], changes: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([getEmployeeSalaryHistory(employee.id), getEmployeeSalaryChanges(employee.id)])
      .then(([response, changes]) => { if (active) setRecord({ salaries: response.data?.salaries || [], advances: response.data?.advances || [], changes: changes.data?.items || [] }); })
      .catch((err) => { if (active) setError(err.message || "Could not load the employee's salary record."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [employee.id]);
  const paidSalaries = record.salaries.filter((slip) => Number(slip.is_paid) === 1);
  const activeAdvances = record.advances.filter((advance) => advance.status !== "cancelled");
  const handleDownload = async (slip) => {
    try { await downloadSalarySlip(slip.id, employee.name, slip.pay_month, slip.pay_year); }
    catch (err) { setError(err.message || "Could not download the salary slip."); }
  };
  return <div className="fixed inset-0 z-[85] grid place-items-center bg-black/50 p-4" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="employee-salary-record-title" onClick={(event) => event.stopPropagation()} className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-xl">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-navy/10 bg-white p-5"><div><h2 id="employee-salary-record-title" className="text-lg font-bold text-navy">Complete salary record</h2><p className="mt-1 text-sm text-muted">{employee.name} · {employee.user_id}</p></div><button type="button" onClick={onClose} className="rounded-lg p-1 text-muted" aria-label="Close"><X size={20}/></button></header>
      <div className="space-y-6 p-5">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {loading ? <div className="flex justify-center p-8"><Loader2 className="animate-spin text-amber"/></div> : <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Last salary paid</p><p className="mt-1 font-bold text-navy">{salaryMoney(employee.last_salary_net)}</p><p className="mt-1 text-xs text-muted">{employee.last_salary_paid_at ? `${salaryHistoryDateLabel(employee.last_salary_paid_at)}${employee.last_salary_period ? ` · ${employee.last_salary_period}` : ""}` : "No salary payment recorded"}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Last advance</p><p className="mt-1 font-bold text-navy">{employee.last_advance_amount != null ? salaryMoney(employee.last_advance_amount) : "None recorded"}</p><p className="mt-1 text-xs text-muted">{employee.last_advance_amount != null ? salaryHistoryDateLabel(employee.last_advance_paid_date) : "No advance recorded"}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Salary records · paid total</p><p className="mt-1 font-bold text-navy">{record.salaries.length} · {salaryMoney(paidSalaries.reduce((sum, slip) => sum + Number(slip.net_salary || 0), 0))}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">Advance records · total taken</p><p className="mt-1 font-bold text-navy">{activeAdvances.length} · {salaryMoney(activeAdvances.reduce((sum, advance) => sum + Number(advance.total_amount || 0), 0))}</p><p className="mt-1 text-xs text-muted">Outstanding: {salaryMoney(activeAdvances.reduce((sum, advance) => sum + Math.max(0, Number(advance.total_amount || 0) - Number(advance.recovered_amount || 0)), 0))}</p></div>
          </div>
          <section className="overflow-hidden rounded-xl border border-navy/10"><div className="border-b border-navy/10 px-4 py-3"><h3 className="font-bold text-navy">Increment &amp; promotion history</h3></div>{record.changes.length ? <div className="divide-y divide-navy/5">{record.changes.map((change) => <article key={change.id} className="p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-navy">{change.change_type === "increment" ? "Salary increment" : "Promotion"}</strong><span className="text-xs text-muted">Effective {salaryHistoryDateLabel(change.effective_date)}</span></div><p className="mt-1 text-sm text-navy">{salaryMoney(change.previous_gross_salary)} <span className="text-muted">to</span> {salaryMoney(change.new_gross_salary)}</p>{change.change_type === "promotion" && <p className="mt-1 text-xs text-muted">{change.previous_designation || "No designation"} to <strong className="text-navy">{change.new_designation}</strong>{change.new_department ? ` | ${change.new_department}` : ""}</p>}<p className="mt-1 text-xs text-muted">{change.reason}{change.changed_by_name ? ` | Applied by ${change.changed_by_name}` : ""}</p></article>)}</div> : <p className="p-4 text-sm text-muted">No increments or promotions recorded.</p>}</section>
          <section className="overflow-hidden rounded-xl border border-navy/10"><div className="border-b border-navy/10 px-4 py-3"><h3 className="font-bold text-navy">Salary payment history</h3></div>{record.salaries.length ? <div className="divide-y divide-navy/5">{record.salaries.map((slip) => { const period = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(Number(slip.pay_year), Number(slip.pay_month) - 1, 1)); const paid = Number(slip.is_paid) === 1; const published = Number(slip.is_published) === 1; return <article key={slip.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold text-navy">{period} · Net salary: {salaryMoney(slip.net_salary)}</p><p className="mt-1 text-xs text-muted">{paid ? `Paid ${salaryHistoryDateLabel(slip.paid_at)}${slip.paid_by_name ? ` by ${slip.paid_by_name}` : ""}` : published ? "Published · payment pending" : "Draft · not paid"} · Advance recovery: {salaryMoney(slip.advance_recovery)} · Other advance deduction: {salaryMoney(Math.max(0, Number(slip.advance_salary || 0) - Number(slip.advance_recovery || 0)))}</p></div><div className="flex items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-bold ${paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-soft text-amber-800"}`}>{paid ? "Paid" : published ? "Pending" : "Draft"}</span><button type="button" onClick={() => handleDownload(slip)} className="rounded-full border border-navy/15 px-3 py-2 text-xs font-bold text-navy"><Download size={14}/></button></div></article>; })}</div> : <p className="p-4 text-sm text-muted">No salary slips recorded.</p>}</section>
          <section className="overflow-hidden rounded-xl border border-navy/10"><div className="border-b border-navy/10 px-4 py-3"><h3 className="font-bold text-navy">Advance history</h3></div>{record.advances.length ? <div className="divide-y divide-navy/5">{record.advances.map((advance) => <article key={advance.id} className="p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold text-navy">{salaryMoney(advance.total_amount)} · {advance.status === "active" ? "Active" : advance.status === "paid" ? "Repaid" : "Cancelled"}</p><span className="text-xs text-muted">Paid on {salaryHistoryDateLabel(advance.paid_date)}</span></div><p className="mt-1 text-xs text-muted">Recovered: {salaryMoney(advance.recovered_amount)} · Balance: {salaryMoney(Math.max(0, Number(advance.total_amount || 0) - Number(advance.recovered_amount || 0)))} · Monthly recovery: {salaryMoney(advance.monthly_installment)} · From {new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(Number(advance.first_recovery_year), Number(advance.first_recovery_month) - 1, 1))}{advance.created_by_name ? ` · Recorded by ${advance.created_by_name}` : ""}</p>{advance.note && <p className="mt-1 text-xs text-muted">Note: {advance.note}</p>}</article>)}</div> : <p className="p-4 text-sm text-muted">No advances recorded.</p>}</section>
        </>}
      </div>
    </section>
  </div>;
}

function CommissionPayoutsTab({ canRecordPayment, canManagePayouts, recordedBy, recorderRole }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  const [filters, setFilters] = useState({ name: "", mobile: "", email: "", applicationNo: "", upiId: "", paymentRef: "", partnerType: "", location: "", fromDate: "", toDate: "", minAmount: "", maxAmount: "" });
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [paymentItem, setPaymentItem] = useState(null);
  const [followupItem, setFollowupItem] = useState(null);
  const [manualEditorOpen, setManualEditorOpen] = useState(false);
  const [manualEditItem, setManualEditItem] = useState(null);
  const [manualPartners, setManualPartners] = useState([]);
  const [manualPartnersLoading, setManualPartnersLoading] = useState(false);
  const [manualPartnerDropdownOpen, setManualPartnerDropdownOpen] = useState(false);
  const [manualPartnerSearch, setManualPartnerSearch] = useState("");
  const [manualApplicationLoading, setManualApplicationLoading] = useState(false);
  const [manualApplications, setManualApplications] = useState([]);
  const [manualSelectedApplicationId, setManualSelectedApplicationId] = useState("");
  const [manualApplicationDropdownOpen, setManualApplicationDropdownOpen] = useState(false);
  const [manualApplicationSearch, setManualApplicationSearch] = useState("");
  const manualApplicationLookupRef = useRef(0);
  const manualInitialPartnerRef = useRef("");
  const [manualForm, setManualForm] = useState({ partnerId: "", systemType: "on_grid", amount: "", applicationNo: "", customerName: "", customerPhone: "", note: "" });
  const [followupForm, setFollowupForm] = useState({ followUpAt: "", note: "" });
  const [paymentForm, setPaymentForm] = useState({ amount: "", paymentMethod: "upi", upiIdOrNumber: "", paymentReference: "", paidAt: "", proof: null });
  const openManualEditor = async (item = null) => {
    manualApplicationLookupRef.current += 1;
    setManualApplicationLoading(false);
    manualInitialPartnerRef.current = "";
    setManualPartnerDropdownOpen(false);
    setManualPartnerSearch("");
    setManualApplications([]);
    setManualSelectedApplicationId("");
    setManualApplicationDropdownOpen(false);
    setManualApplicationSearch("");
    setManualEditItem(item);
    setManualForm({
      partnerId: item?.recipient_partner_id ? String(item.recipient_partner_id) : "",
      systemType: item?.system_type === "hybrid" ? "hybrid" : "on_grid",
      amount: item ? String(item.amount) : "",
      applicationNo: item?.application_no && item.application_no !== "MANUAL" ? item.application_no : "",
      customerName: item?.customer_name === "Manual commission" ? "" : (item?.customer_name || ""),
      customerPhone: item?.customer_phone || "",
      note: item?.note || "",
    });
    setManualEditorOpen(true);
    setError(""); setNotice("");
    if (!manualPartners.length) {
      setManualPartnersLoading(true);
      try {
        const [approved, active] = await Promise.all([
          apiFetch("/admin/partners?limit=100&status=approved"),
          apiFetch("/admin/partners?limit=100&status=active"),
        ]);
        const byId = new Map([...(approved.data?.items || []), ...(active.data?.items || [])].map((partner) => [Number(partner.id), partner]));
        setManualPartners([...byId.values()].sort((a, b) => String(a.company_name || a.contact_name || "").localeCompare(String(b.company_name || b.contact_name || ""))));
      } catch (err) { setError(err.message || "Could not load approved partners."); }
      finally { setManualPartnersLoading(false); }
    }
  };
  const selectManualPartner = async (partner, forceLookup = false) => {
    setManualPartnerDropdownOpen(false);
    setManualPartnerSearch("");
    const partnerId = String(partner.id);
    if (!forceLookup && partnerId === String(manualForm.partnerId)) return;

    const lookupId = ++manualApplicationLookupRef.current;
    setManualApplicationLoading(true);
    setError("");
    setNotice("");
    setManualApplications([]);
    setManualSelectedApplicationId("");
    setManualApplicationDropdownOpen(false);
    setManualApplicationSearch("");
    const preserveEditedApplication = forceLookup && manualEditItem && partnerId === String(manualEditItem.recipient_partner_id);
    setManualForm((current) => preserveEditedApplication
      ? { ...current, partnerId }
      : { ...current, partnerId, systemType: "on_grid", applicationNo: "", customerName: "", customerPhone: "" });
    try {
      const partnerNames = [...new Set([partner.company_name, partner.contact_name]
        .map((name) => String(name || "").trim())
        .filter(Boolean))];
      const responses = await Promise.all(partnerNames.map(async (name) => {
        const firstPage = await listApplications({ partner: name, page: "1", limit: "100", sortBy: "created_at", sortOrder: "desc" });
        const totalPages = Math.max(1, Number(firstPage.data?.pages || firstPage.data?.pagination?.totalPages || firstPage.data?.totalPages || 1));
        if (totalPages === 1) return firstPage;
        const remainingPages = await Promise.all(Array.from({ length: totalPages - 1 }, (_, index) =>
          listApplications({ partner: name, page: String(index + 2), limit: "100", sortBy: "created_at", sortOrder: "desc" })
        ));
        return { data: { items: [...(firstPage.data?.items || []), ...remainingPages.flatMap((response) => response.data?.items || [])] } };
      }));
      if (lookupId !== manualApplicationLookupRef.current) return;
      const exactNames = new Set(partnerNames.map((name) => name.toLocaleLowerCase()));
      const matches = [...new Map(responses.flatMap((response) => response.data?.items || [])
        .filter((application) => [application.super_vendor_name, application.vendor_name, application.sub_vendor_name, application.sales_executive_name]
          .some((name) => exactNames.has(String(name || "").trim().toLocaleLowerCase())))
        .map((application) => [application.id, application])).values()]
        .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
      const uniqueMatches = [...new Map(matches.map((application) => [application.id, application])).values()];
      setManualApplications(uniqueMatches);
      if (preserveEditedApplication) {
        const existingApplication = uniqueMatches.find((application) =>
          (manualEditItem.application_no && application.application_no === manualEditItem.application_no)
          || (manualEditItem.customer_name && application.full_name === manualEditItem.customer_name)
        );
        setManualSelectedApplicationId(existingApplication ? String(existingApplication.id) : "__manual__");
      }
      if (uniqueMatches.length) {
        setNotice(`${uniqueMatches.length} linked customer/project${uniqueMatches.length === 1 ? "" : "s"} found. Select one to fill its details.`);
      } else {
        setNotice("No linked application found for this partner. You can enter the optional fields manually.");
      }
    } catch (err) {
      if (lookupId === manualApplicationLookupRef.current) {
        setError(err.message || "Could not look up this partner's applications. You can still enter the optional fields manually.");
      }
    } finally {
      if (lookupId === manualApplicationLookupRef.current) setManualApplicationLoading(false);
    }
  };
  const selectManualApplication = (applicationId) => {
    setManualSelectedApplicationId(applicationId);
    setManualApplicationDropdownOpen(false);
    setManualApplicationSearch("");
    if (applicationId === "__manual__") {
      setManualForm((current) => ({ ...current, applicationNo: "", customerName: "", customerPhone: "" }));
      setNotice("Enter the customer/project details manually.");
      return;
    }
    const application = manualApplications.find((item) => String(item.id) === String(applicationId));
    if (!application) return;
    const rawSystemType = String(application.system_type || "").toLowerCase();
    setManualForm((current) => ({
      ...current,
      applicationNo: application.application_no || "",
      customerName: application.full_name || "",
      customerPhone: application.phone_number || "",
      systemType: rawSystemType.includes("hybrid") ? "hybrid" : "on_grid",
    }));
    setError("");
    setNotice(`Details filled from ${application.application_no || application.full_name || "the selected customer/project"}.`);
  };
  useEffect(() => {
    if (!manualEditorOpen || !manualForm.partnerId) return;
    if (manualInitialPartnerRef.current === String(manualForm.partnerId)) {
      return;
    }
    manualInitialPartnerRef.current = "";
    const partner = manualPartners.find((item) => String(item.id) === String(manualForm.partnerId));
    if (partner) selectManualPartner(partner, true);
  }, [manualForm.partnerId, manualEditorOpen, manualPartners]);
  const saveManualPayout = async (event) => {
    event.preventDefault();
    if (manualApplicationLoading) { setError("Wait for the selected partner's application details to load."); return; }
    if (!manualForm.partnerId) { setError("Choose a partner first."); return; }
    const payload = { ...manualForm, partnerId: Number(manualForm.partnerId) };
    setSavingId(manualEditItem?.id || "manual"); setError(""); setNotice("");
    try {
      if (manualEditItem) await updateCommissionPayout(manualEditItem.id, payload);
      else await createManualCommissionPayout(payload);
      setManualEditorOpen(false);
      setNotice(manualEditItem ? "Commission payout updated." : "Manual commission added. Record payment after the transfer is complete.");
      await loadItems();
    } catch (err) { setError(err.message || "Could not save the commission payout."); }
    finally { setSavingId(null); }
  };
  const removePayout = async (item) => {
    if (!window.confirm(`Move ${item.recipient_name}'s ${item.system_type === "hybrid" ? "Hybrid" : "On-Grid"} commission to Trash? You can restore it later.`)) return;
    setSavingId(item.id); setError(""); setNotice("");
    try {
      await deleteCommissionPayout(item.id);
      setNotice("Commission moved to Trash. Restore it from the Owner Panel's Trash / Restore section.");
      await loadItems();
    } catch (err) { setError(err.message || "Could not move this commission to Trash."); }
    finally { setSavingId(null); }
  };
  const loadItems = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await listCommissionPayouts({ status, ...filters });
      setItems(response.data?.items || []);
    } catch (err) { setError(err.message || "Could not load commission payouts."); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadItems(); }, []);
  const update = async (item, nextStatus, paymentReference = "", note = "") => {
    setSavingId(item.id);
    setError("");
    try {
      await updateCommissionPayoutStatus(item.id, { status: nextStatus, paymentReference, note });
      await loadItems();
    } catch (err) { setError(err.message || "Could not update the commission record."); setSavingId(null); }
    finally { setSavingId(null); }
  };
  const approve = (item) => {
    if (window.confirm("Please confirm that the installation is complete and the customer's agreed payment has been received.")) update(item, "approved");
  };
  const markPaid = (item) => {
    const date = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    setPaymentItem(item);
    setPaymentForm({ amount: Number(item.outstanding_amount ?? item.amount).toFixed(2), paymentMethod: "upi", upiIdOrNumber: "", paymentReference: "", paidAt: date.toISOString().slice(0, 16), proof: null });
    setError(""); setNotice("");
  };
  const openFollowup = (item) => {
    const date = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    date.setDate(date.getDate() + 1);
    setFollowupItem(item);
    setFollowupForm({ followUpAt: date.toISOString().slice(0, 16), note: "" });
    setError(""); setNotice("");
  };
  const saveFollowup = async (event) => {
    event.preventDefault();
    if (!followupItem) return;
    setSavingId(followupItem.id); setError(""); setNotice("");
    try {
      await addCommissionPayoutFollowup(followupItem.id, followupForm);
      setFollowupItem(null);
      setNotice("Follow-up saved. The entry is added to payout history.");
      await loadItems();
    } catch (err) { setError(err.message || "Could not save the follow-up."); }
    finally { setSavingId(null); }
  };
  const completeFollowup = async (item, followup) => {
    setSavingId(item.id); setError("");
    try {
      await completeCommissionPayoutFollowup(item.id, followup.id);
      await loadItems();
    } catch (err) { setError(err.message || "Could not complete the follow-up."); }
    finally { setSavingId(null); }
  };
  const savePayment = async (event) => {
    event.preventDefault();
    if (!paymentItem) return;
    if (paymentForm.paymentMethod === "upi" && !paymentForm.upiIdOrNumber.trim()) { setError("Enter the recipient UPI ID or mobile number."); return; }
    setSavingId(paymentItem.id); setError(""); setNotice("");
    try {
      const uploaded = paymentForm.proof
        ? await uploadFilesToS3("commission-payouts", { proof: paymentForm.proof })
        : null;
      const response = await recordCommissionPayoutPayment(paymentItem.id, {
        amount: paymentForm.amount, paymentMethod: paymentForm.paymentMethod,
        upiIdOrNumber: paymentForm.upiIdOrNumber, paymentReference: paymentForm.paymentReference,
        paidAt: paymentForm.paidAt, paymentProofKey: uploaded?.proof || "",
      });
      setPaymentItem(null);
      setNotice(response.data?.emailSent
        ? paymentForm.proof
          ? "Payment saved. Receipt is in the partner dashboard and was emailed."
          : "Payment saved and notification emailed to the partner."
        : `Payment saved to the partner dashboard. Email not sent: ${response.data?.emailError || "check the partner email / mail configuration"}`);
      await loadItems();
    } catch (err) { setError(err.message || "Could not record this payment."); }
    finally { setSavingId(null); }
  };
  const cancel = (item) => {
    if (!window.confirm(`Cancel the Rs. ${Number(item.amount).toLocaleString("en-IN")} commission for ${item.recipient_name}?`)) return;
    const note = window.prompt("Reason for cancellation (optional):") || "";
    update(item, "cancelled", "", note);
  };
  const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const inputClass = "min-w-0 rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm text-navy";
  const selectedManualPartner = manualPartners.find((partner) => String(partner.id) === String(manualForm.partnerId));
  const selectedManualApplication = manualApplications.find((application) => String(application.id) === String(manualSelectedApplicationId));
  const filteredManualApplications = manualApplications.filter((application) =>
    `${application.full_name || ""} ${application.application_no || ""} ${application.phone_number || ""}`.toLowerCase().includes(manualApplicationSearch.trim().toLowerCase())
  );
  const filteredManualPartners = manualPartners.filter((partner) => {
    const term = manualPartnerSearch.trim().toLowerCase();
    if (!term) return true;
    return [partner.company_name, partner.contact_name, partner.email, partner.phone, partner.partner_type]
      .some((value) => String(value || "").toLowerCase().includes(term));
  });
  const partnerTypeLabel = (value) => ({ super_vendor: "Super-vendor", vendor: "Vendor", sub_vendor: "Sub-vendor", dealer: "Dealer" })[value] || value || "-";
  const locationLabel = (item) => item.application_district || item.recipient_city || item.application_location || "-";
  const clearFilters = () => {
    setStatus("");
    const emptyFilters = { name: "", mobile: "", email: "", applicationNo: "", upiId: "", paymentRef: "", partnerType: "", location: "", fromDate: "", toDate: "", minAmount: "", maxAmount: "" };
    setFilters(emptyFilters);
    setLoading(true); setError("");
    listCommissionPayouts({ status: "" }).then((response) => setItems(response.data?.items || [])).catch((err) => setError(err.message || "Could not load commission payouts.")).finally(() => setLoading(false));
  };
  const downloadReport = () => {
    const esc = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = [["Partner", "Mobile", "Email", "District", "State", "PIN", "Partner type", "Application", "Customer", "Customer mobile", "Commission", "Paid", "Balance", "Payment date/time", "Method", "UPI / number", "UTR / reference", "Recorded by", "Recorder role", "Proof URL", "Follow-up date/time", "Follow-up note", "Follow-up status", "Follow-up owner/HR", "Status"]];
    items.forEach((item) => {
      const payments = item.payments?.length ? item.payments : [null];
      payments.forEach((payment) => {
        const followups = item.followups?.length ? item.followups : [null];
        followups.forEach((followup) => rows.push([item.recipient_name, item.recipient_phone, item.recipient_email, item.application_district || item.recipient_city || item.application_location || "", item.application_state || item.recipient_state || "", item.application_pincode || item.recipient_pincode || "", partnerTypeLabel(item.recipient_partner_type), item.application_no, item.customer_name, item.customer_phone, item.amount, payment?.amount || 0, item.outstanding_amount, payment?.paid_at || item.paid_at || "", payment?.payment_method || "", payment?.upi_id_or_number || "", payment?.payment_reference || item.payment_reference || "", payment?.paid_by_name || item.paid_by_name || "", payment?.paid_by_role || "", payment?.payment_proof_url || "", followup?.follow_up_at || "", followup?.note || "", followup?.status || "", followup?.created_by_name || "", item.display_status || item.status]));
      });
    });
    const blob = new Blob([rows.map((row) => row.map(esc).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `partner-commission-payments-${new Date().toISOString().slice(0, 10)}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };
  return <section className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
    <div className="border-b border-navy/10 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-navy">Vendor / Partner Commission Payouts</h2><p className="mt-1 text-xs text-muted">Installation commissions and owner-entered On-Grid / Hybrid commissions.</p></div>
        <div className="flex flex-wrap gap-2">{canManagePayouts && <button onClick={() => openManualEditor()} className="rounded-full bg-amber px-4 py-2 text-sm font-bold text-navy">+ Add manual commission</button>}<select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass}><option value="">All statuses</option><option value="pending">Pending review</option><option value="approved">Approved / unpaid</option><option value="partially_paid">Partially paid</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option></select><button onClick={downloadReport} className="rounded-full border border-navy/15 px-4 py-2 text-sm font-semibold text-navy">Download report</button></div>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <input value={filters.name} onChange={(event) => setFilter("name", event.target.value)} placeholder="Partner / customer name" className={inputClass}/>
        <input value={filters.mobile} onChange={(event) => setFilter("mobile", event.target.value)} placeholder="Mobile number" className={inputClass}/>
        <input value={filters.email} onChange={(event) => setFilter("email", event.target.value)} placeholder="Email address" className={inputClass}/>
        <input value={filters.applicationNo} onChange={(event) => setFilter("applicationNo", event.target.value)} placeholder="Application number" className={inputClass}/>
        <input value={filters.upiId} onChange={(event) => setFilter("upiId", event.target.value)} placeholder="UPI ID / number" className={inputClass}/>
        <input value={filters.paymentRef} onChange={(event) => setFilter("paymentRef", event.target.value)} placeholder="UTR / transaction reference" className={inputClass}/>
        <select value={filters.partnerType} onChange={(event) => setFilter("partnerType", event.target.value)} className={inputClass}><option value="">All partner types</option><option value="super_vendor">Super-vendor</option><option value="vendor">Vendor</option><option value="sub_vendor">Sub-vendor</option><option value="dealer">Dealer</option></select>
        <input value={filters.location} onChange={(event) => setFilter("location", event.target.value)} placeholder="Location / state" className={inputClass}/>
        <label className="flex items-center gap-2 text-xs text-muted">From<input type="date" value={filters.fromDate} onChange={(event) => setFilter("fromDate", event.target.value)} className={`${inputClass} flex-1`}/></label>
        <label className="flex items-center gap-2 text-xs text-muted">To<input type="date" value={filters.toDate} onChange={(event) => setFilter("toDate", event.target.value)} className={`${inputClass} flex-1`}/></label>
        <input type="number" min="0" step="0.01" value={filters.minAmount} onChange={(event) => setFilter("minAmount", event.target.value)} placeholder="Minimum amount" className={inputClass}/>
        <input type="number" min="0" step="0.01" value={filters.maxAmount} onChange={(event) => setFilter("maxAmount", event.target.value)} placeholder="Maximum amount" className={inputClass}/>
        <button onClick={loadItems} className="rounded-full bg-navy px-5 py-2.5 text-sm font-bold text-white">Search / Apply filters</button>
        <button onClick={clearFilters} className="rounded-full border border-navy/15 px-5 py-2.5 text-sm font-semibold text-navy">Clear filters</button>
      </div>
    </div>
    <p className="border-b border-navy/10 bg-amber-50 px-5 py-3 text-xs text-navy">Automatic and manual commissions appear here. Owner or HR records each completed bank/UPI transfer with recipient details, date/time, reference and proof. Partial payments keep a balance open for follow-up. Deleted entries can be restored from Owner Panel &gt; Trash / Restore.</p>
    {notice && <p role="status" className="m-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <div className="flex justify-center p-10"><Loader2 className="animate-spin text-amber"/></div>
      : !items.length ? <p className="p-8 text-center text-sm text-muted">No commission records match this filter. Commissions are generated from completed installations or entered manually by the owner.</p>
      : <div className="overflow-x-auto"><table className="w-full min-w-[1550px] text-sm"><thead><tr className="border-b border-navy/10 text-left text-xs text-muted"><th className="p-3">Project / customer</th><th className="p-3">Partner / payee</th><th className="p-3">Type</th><th className="p-3">Mobile / email</th><th className="p-3">Location</th><th className="p-3">Payer</th><th className="p-3">Commission / paid / balance</th><th className="p-3">Payment history</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{items.map((item) => { const displayStatus = item.display_status || item.status; return <tr key={item.id} className="border-b border-navy/5 last:border-0 align-top"><td className="p-3"><p className="font-mono text-xs">{item.application_no}</p>{item.source === "manual" && <span className="mt-1 inline-block rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">Manual entry</span>}<p className="mt-1 font-semibold text-navy">{item.customer_name}</p>{item.customer_phone && <p className="mt-1 text-xs text-muted">Customer mobile: {item.customer_phone}</p>}<p className="mt-1 text-xs text-muted">{item.system_type === "on_grid" ? "On-Grid" : item.system_type === "hybrid" ? "Hybrid" : item.system_type}</p></td><td className="p-3 font-semibold">{item.recipient_name}</td><td className="p-3">{partnerTypeLabel(item.recipient_partner_type)}</td><td className="p-3"><span className="block">{item.recipient_phone || "-"}</span><span className="text-xs text-muted">{item.recipient_email || "-"}</span></td><td className="p-3"><span className="block">{locationLabel(item)}</span>{(item.application_state || item.recipient_state) && <span className="block text-xs text-muted">{item.application_state || item.recipient_state}</span>}{(item.application_pincode || item.recipient_pincode) && <span className="block text-xs text-muted">PIN {item.application_pincode || item.recipient_pincode}</span>}</td><td className="p-3">{item.payer_name}</td><td className="p-3"><p>Payable: <strong>{money(item.amount)}</strong></p><p className="text-emerald-700">Paid: {money(item.paid_amount)}</p><p className="text-xs text-muted">Balance: {money(item.outstanding_amount)}</p></td><td className="p-3"><div className="space-y-3">{item.payments?.length ? item.payments.map((payment) => <div key={payment.id} className="min-w-48 border-b border-navy/5 pb-2 last:border-0"><p className="font-semibold">{money(payment.amount)} · {formatDateTime(payment.paid_at)}</p><p className="text-xs text-muted">{payment.payment_method?.replace("_", " ")} · {payment.upi_id_or_number || "UPI/number not entered"}</p><p className="text-xs text-muted">Ref: {payment.payment_reference || "Not provided"} · By {payment.paid_by_name || "Owner"}{payment.paid_by_role ? ` (${payment.paid_by_role === "owner" ? "Owner" : "HR"})` : ""}</p>{payment.payment_proof_url && <a href={payment.payment_proof_url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-700 underline">View proof</a>}</div>) : <span className="text-xs text-muted">No payment recorded</span>}</div><div className="mt-3 border-t border-navy/10 pt-2"><p className="mb-1 text-xs font-bold text-navy">Follow-up history</p>{item.followups?.length ? item.followups.map((followup) => <div key={followup.id} className="mb-2 border-b border-navy/5 pb-2 text-xs last:border-0"><p className="font-semibold">{formatDateTime(followup.follow_up_at)} · {followup.status === "completed" ? "Completed" : "Open"}</p><p className="text-muted">{followup.note}</p><p className="text-muted">Added by {followup.created_by_name || "Owner / HR"}</p>{followup.status === "open" && <button disabled={savingId === item.id} onClick={() => completeFollowup(item, followup)} className="mt-1 rounded-full border border-emerald-200 px-2 py-1 font-semibold text-emerald-700">Mark complete</button>}</div>) : <span className="text-xs text-muted">No follow-up scheduled</span>}</div></td><td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${displayStatus === "paid" ? "bg-emerald-50 text-emerald-700" : displayStatus === "cancelled" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-navy"}`}>{displayStatus.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())}</span></td><td className="p-3"><div className="flex flex-wrap gap-2">{canManagePayouts && item.status !== "cancelled" && <button disabled={savingId === item.id} onClick={() => openManualEditor(item)} className="rounded-full border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 disabled:opacity-50">Edit</button>}{canManagePayouts && <button disabled={savingId === item.id} onClick={() => removePayout(item)} className="rounded-full border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Delete</button>}{item.status === "pending" && <button disabled={savingId === item.id} onClick={() => approve(item)} className="rounded-full bg-navy px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Approve</button>}{canRecordPayment && item.status === "approved" && Number(item.outstanding_amount) > 0 && <><button disabled={savingId === item.id} onClick={() => markPaid(item)} className="rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-50">Record payment</button><button disabled={savingId === item.id} onClick={() => openFollowup(item)} className="rounded-full border border-navy/15 px-3 py-2 text-xs font-semibold text-navy disabled:opacity-50">Add follow-up</button></>}{["pending", "approved"].includes(item.status) && Number(item.paid_amount) === 0 && <button disabled={savingId === item.id} onClick={() => cancel(item)} className="rounded-full border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Cancel</button>}</div></td></tr>; })}</tbody></table></div>}
    {manualEditorOpen && <div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-4" onClick={() => !savingId && setManualEditorOpen(false)}><form onSubmit={saveManualPayout} onClick={(event) => event.stopPropagation()} className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-start justify-between gap-4"><div><h3 className="text-lg font-bold text-navy">{manualEditItem ? "Edit commission payout" : "Add manual commission"}</h3><p className="mt-1 text-sm text-muted">Choose the payee, On-Grid or Hybrid, and the commission amount. Then use Record payment after transfer.</p></div><button type="button" disabled={Boolean(savingId)} onClick={() => setManualEditorOpen(false)} className="rounded-lg px-2 py-1 text-muted">Close</button></div><div className="grid gap-3 sm:grid-cols-2"><div className="sm:col-span-2"><p id="manual-commission-partner-label" className="text-xs font-semibold text-muted">Partner</p><button type="button" disabled={manualPartnersLoading || (Boolean(manualEditItem?.paid_amount) && Number(manualEditItem.paid_amount) > 0)} aria-haspopup="listbox" aria-labelledby="manual-commission-partner-label" aria-expanded={manualPartnerDropdownOpen} onClick={() => { setManualPartnerDropdownOpen((open) => !open); setManualPartnerSearch(""); }} className={`${inputClass} mt-1 flex w-full items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-muted`}><span className={selectedManualPartner ? "truncate text-navy" : "truncate text-muted"}>{manualPartnersLoading ? "Loading partners..." : selectedManualPartner ? `${selectedManualPartner.company_name || selectedManualPartner.contact_name} - ${partnerTypeLabel(selectedManualPartner.partner_type)}` : "Select a partner"}</span><ChevronDown size={16} className={`shrink-0 transition-transform ${manualPartnerDropdownOpen ? "rotate-180" : ""}`}/></button>{manualPartnerDropdownOpen && <div className="mt-2 overflow-hidden rounded-xl border border-navy/15 bg-white shadow-lg"><div className="relative border-b border-navy/10 p-2"><Search size={15} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted"/><input autoFocus value={manualPartnerSearch} onChange={(event) => setManualPartnerSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setManualPartnerDropdownOpen(false); if (event.key === "Enter") event.preventDefault(); }} placeholder="Search name, email, phone, or partner type" className="w-full rounded-lg border border-navy/10 py-2 pl-9 pr-3 text-sm text-navy outline-none focus:border-amber"/></div><div role="listbox" aria-labelledby="manual-commission-partner-label" className="max-h-52 overflow-y-auto p-1">{filteredManualPartners.length ? filteredManualPartners.map((partner) => <button key={partner.id} type="button" role="option" aria-selected={String(partner.id) === String(manualForm.partnerId)} onClick={() => { setManualForm((current) => ({ ...current, partnerId: String(partner.id) })); setManualPartnerDropdownOpen(false); setManualPartnerSearch(""); }} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-amber-50 ${String(partner.id) === String(manualForm.partnerId) ? "bg-amber-50 font-semibold text-navy" : "text-navy"}`}><span className="min-w-0 truncate">{partner.company_name || partner.contact_name || `Partner ${partner.id}`}</span><span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[11px] capitalize text-muted">{partnerTypeLabel(partner.partner_type)}</span></button>) : <p className="px-3 py-5 text-center text-sm text-muted">No matching partners found.</p>}</div></div>}</div><label className="text-xs font-semibold text-muted">System type<select value={manualForm.systemType} onChange={(event) => setManualForm({ ...manualForm, systemType: event.target.value })} className={`${inputClass} mt-1 w-full`}><option value="on_grid">On-Grid</option><option value="hybrid">Hybrid</option></select></label><label className="text-xs font-semibold text-muted">Commission amount (Rs.)<input required type="number" min="0.01" max="1000000000" step="0.01" value={manualForm.amount} onChange={(event) => setManualForm({ ...manualForm, amount: event.target.value })} className={`${inputClass} mt-1 w-full`}/></label><label className="text-xs font-semibold text-muted">Application number (optional)<input maxLength="30" value={manualForm.applicationNo} onChange={(event) => setManualForm({ ...manualForm, applicationNo: event.target.value })} placeholder="Leave blank for manual entry" className={`${inputClass} mt-1 w-full`}/></label><label className="text-xs font-semibold text-muted">Customer / project name (optional)<button type="button" disabled={manualApplicationLoading || !manualForm.partnerId} aria-haspopup="listbox" aria-expanded={manualApplicationDropdownOpen} onClick={() => { setManualApplicationDropdownOpen((open) => !open); setManualApplicationSearch(""); }} className={`${inputClass} mt-1 flex w-full items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-muted`}><span className="truncate">{manualApplicationLoading ? "Loading customers/projects..." : selectedManualApplication ? `${selectedManualApplication.full_name || "Unnamed customer"}${selectedManualApplication.application_no ? ` · ${selectedManualApplication.application_no}` : ""}` : manualSelectedApplicationId === "__manual__" ? (manualForm.customerName || "Enter customer/project manually") : (manualForm.customerName || (manualForm.partnerId ? "Select a customer/project" : "Select a partner first"))}</span><ChevronDown size={16} className={`shrink-0 transition-transform ${manualApplicationDropdownOpen ? "rotate-180" : ""}`}/></button>{manualApplicationDropdownOpen && <div className="mt-2 overflow-hidden rounded-xl border border-navy/15 bg-white shadow-lg"><div className="relative border-b border-navy/10 p-2"><Search size={15} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted"/><input autoFocus value={manualApplicationSearch} onChange={(event) => setManualApplicationSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setManualApplicationDropdownOpen(false); if (event.key === "Enter") event.preventDefault(); }} placeholder="Search customer, project, or application" className="w-full rounded-lg border border-navy/10 py-2 pl-9 pr-3 text-sm text-navy outline-none focus:border-amber"/></div><div role="listbox" className="max-h-48 overflow-y-auto p-1">{filteredManualApplications.map((application) => <button key={application.id} type="button" role="option" aria-selected={String(application.id) === String(manualSelectedApplicationId)} onClick={() => selectManualApplication(String(application.id))} className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-amber-50 ${String(application.id) === String(manualSelectedApplicationId) ? "bg-amber-50 font-semibold text-navy" : "text-navy"}`}><span className="block truncate">{application.full_name || "Unnamed customer"}</span>{application.application_no && <span className="mt-0.5 block text-xs text-muted">{application.application_no}</span>}</button>)}{!filteredManualApplications.length && <p className="px-3 py-4 text-center text-sm text-muted">{manualApplications.length ? "No matching customers/projects." : "No linked projects found."}</p>}<button type="button" role="option" aria-selected={manualSelectedApplicationId === "__manual__"} onClick={() => selectManualApplication("__manual__")} className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-navy hover:bg-amber-50">Enter customer/project manually</button></div></div>}{manualSelectedApplicationId === "__manual__" && <input maxLength="120" value={manualForm.customerName} onChange={(event) => setManualForm({ ...manualForm, customerName: event.target.value })} placeholder="Customer / project name" className={`${inputClass} mt-1 w-full`}/>}</label><label className="text-xs font-semibold text-muted">Customer mobile number (optional)<input type="tel" maxLength="30" value={manualForm.customerPhone} onChange={(event) => setManualForm({ ...manualForm, customerPhone: event.target.value })} className={`${inputClass} mt-1 w-full`}/></label><label className="text-xs font-semibold text-muted sm:col-span-2">Note (optional)<textarea maxLength="2000" value={manualForm.note} onChange={(event) => setManualForm({ ...manualForm, note: event.target.value })} className={`${inputClass} mt-1 min-h-20 w-full`}/></label></div>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}<div className="flex justify-end gap-2"><button type="button" disabled={Boolean(savingId)} onClick={() => setManualEditorOpen(false)} className="rounded-full border border-navy/15 px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={Boolean(savingId) || manualPartnersLoading || !manualPartners.length || !manualForm.partnerId} className="rounded-full bg-amber px-5 py-2 text-sm font-bold text-navy disabled:opacity-50">{savingId ? "Saving..." : manualEditItem ? "Save changes" : "Add commission"}</button></div></form></div>}{paymentItem && <div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-4" onClick={() => !savingId && setPaymentItem(null)}><form onSubmit={savePayment} onClick={(event) => event.stopPropagation()} className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-start justify-between gap-4"><div><h3 className="text-lg font-bold text-navy">Record partner payment</h3><p className="mt-1 text-sm text-muted">{paymentItem.recipient_name} · {paymentItem.recipient_phone || "No mobile"}</p><p className="text-xs text-muted">Payable {money(paymentItem.amount)} · Balance {money(paymentItem.outstanding_amount ?? paymentItem.amount)}</p><p className="mt-1 text-xs font-semibold text-navy">Recorded by: {recordedBy || recorderRole} ({recorderRole}); saved automatically.</p><p className="mt-1 text-xs text-muted">Record only after the bank or UPI transfer is complete. Partial amounts leave the remaining balance open.</p></div><button type="button" disabled={Boolean(savingId)} onClick={() => setPaymentItem(null)} className="rounded-lg px-2 py-1 text-muted">Close</button></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-muted">Payment amount (Rs.)<input required type="number" min="0.01" max={paymentItem.outstanding_amount ?? paymentItem.amount} step="0.01" value={paymentForm.amount} onChange={(event) => setPaymentForm({ ...paymentForm, amount: event.target.value })} className={`${inputClass} mt-1 w-full`}/></label><label className="text-xs font-semibold text-muted">Payment method<select value={paymentForm.paymentMethod} onChange={(event) => setPaymentForm({ ...paymentForm, paymentMethod: event.target.value })} className={`${inputClass} mt-1 w-full`}><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option><option value="other">Other</option></select></label><label className="text-xs font-semibold text-muted">UPI ID / number<input maxLength="160" value={paymentForm.upiIdOrNumber} onChange={(event) => setPaymentForm({ ...paymentForm, upiIdOrNumber: event.target.value })} placeholder="Recipient UPI ID or mobile number" className={`${inputClass} mt-1 w-full`}/></label><label className="text-xs font-semibold text-muted">Transaction reference / UTR (optional)<input maxLength="160" value={paymentForm.paymentReference} onChange={(event) => setPaymentForm({ ...paymentForm, paymentReference: event.target.value })} className={`${inputClass} mt-1 w-full`}/></label><label className="text-xs font-semibold text-muted">Payment date and time<input required type="datetime-local" value={paymentForm.paidAt} onChange={(event) => setPaymentForm({ ...paymentForm, paidAt: event.target.value })} className={`${inputClass} mt-1 w-full`}/></label><label className="text-xs font-semibold text-muted sm:col-span-2">Screenshot / payment receipt (optional)<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setPaymentForm({ ...paymentForm, proof: event.target.files?.[0] || null })} className="mt-1 block w-full rounded-lg border border-navy/15 p-2 text-sm"/><span className="mt-1 block font-normal">JPG, PNG, WebP, or PDF</span></label></div>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}<div className="flex justify-end gap-2"><button type="button" disabled={Boolean(savingId)} onClick={() => setPaymentItem(null)} className="rounded-full border border-navy/15 px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={Boolean(savingId)} className="rounded-full bg-amber px-5 py-2 text-sm font-bold text-navy disabled:opacity-50">{savingId === paymentItem.id ? "Saving payment..." : "Save payment & notify partner"}</button></div></form></div>}
    {followupItem && <div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-4" onClick={() => !savingId && setFollowupItem(null)}><form onSubmit={saveFollowup} onClick={(event) => event.stopPropagation()} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-start justify-between gap-4"><div><h3 className="text-lg font-bold text-navy">Schedule payment follow-up</h3><p className="mt-1 text-sm text-muted">{followupItem.recipient_name} - Remaining {money(followupItem.outstanding_amount)}</p></div><button type="button" disabled={Boolean(savingId)} onClick={() => setFollowupItem(null)} className="rounded-lg px-2 py-1 text-muted">Close</button></div><label className="block text-xs font-semibold text-muted">Follow-up date and time<input required type="datetime-local" value={followupForm.followUpAt} onChange={(event) => setFollowupForm({ ...followupForm, followUpAt: event.target.value })} className={inputClass+" mt-1 w-full"}/></label><label className="block text-xs font-semibold text-muted">Follow-up details<textarea required maxLength="2000" value={followupForm.note} onChange={(event) => setFollowupForm({ ...followupForm, note: event.target.value })} placeholder="Who will contact the partner and what needs follow-up?" className={inputClass+" mt-1 min-h-24 w-full"}/></label>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}<div className="flex justify-end gap-2"><button type="button" disabled={Boolean(savingId)} onClick={() => setFollowupItem(null)} className="rounded-full border border-navy/15 px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={Boolean(savingId)} className="rounded-full bg-amber px-5 py-2 text-sm font-bold text-navy">{savingId === followupItem.id ? "Saving..." : "Save follow-up"}</button></div></form></div>}
  </section>;
}
function OverviewTab() {
  const [stats, setStats] = useState(null);
  const [empStats, setEmpStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [branchStats, setBranchStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clearingActivity, setClearingActivity] = useState(false);

  const handleClearActivity = async () => {
    if (!window.confirm("Clear all recent activity entries? This cannot be undone.")) return;
    setClearingActivity(true);
    try {
      await clearRecentActivity();
      setActivity([]);
    } catch (err) {
      alert(err.message || "Could not clear recent activity.");
    } finally {
      setClearingActivity(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const [s, e, a, b] = await Promise.all([
          getDashboardStats(),
          getEmployeeStats(),
          getRecentActivity(20),
          getBranchStats(),
        ]);
        setStats(s.data);
        setEmpStats(e.data);
        setActivity(a.data.items || []);
        setBranchStats(b.data.items || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading)
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-amber" />
      </div>
    );

  if (error)
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );

  const applicationStatuses = stats.applications?.byStatus || {};
  const totalLoanDisbursed = [
    "loan_disbursed_successfully_phase_1",
    "loan_disbursed_phase_2",
    "customer_full_loan_amount_disbursed",
  ].reduce((total, status) => total + Number(applicationStatuses[status] || 0), 0);
  const subsidyCases = Number(applicationStatuses.consumer_subsidy_pending || 0)
    + Number(applicationStatuses.consumer_subsidy_disbursed || 0);

  return (
    <div className="space-y-6">
      {/* ── Welcome banner ── */}
      <DashboardWelcome
        name="Manyata Enterprises"
        description="Here's a quick overview of your business at a glance."
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Applications"
          value={stats.applications.total}
          icon={FileText}
        />
        <StatCard label="Branches" value={stats.branches.total} icon={Building2} />
        <StatCard label="Employees" value={stats.employees} icon={Users} />
        <StatCard label="Partners" value={stats.partners} icon={Handshake} />
        <StatCard label="Careers" value={stats.careers} icon={FileText} />
        <StatCard label="Join Us" value={stats.joinUs} icon={Users} />
        <StatCard label="Contacts" value={stats.contacts} icon={FileText} />
        <StatCard label="Total Loan Disbursed" value={totalLoanDisbursed} icon={Banknote} />
        <StatCard label="Installations" value={stats.installations.total} icon={Wrench} />
        <StatCard label="Subsidy" value={subsidyCases} icon={Banknote} />
      </div>

      <div className="rounded-2xl border border-navy/10 bg-white p-6">
        <h2 className="text-sm font-bold text-navy">Branch-wise Applications</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-left text-xs font-semibold text-muted">
                <th className="py-2 pr-4 whitespace-nowrap">Branch</th>
                <th className="py-2 px-3 whitespace-nowrap">Total</th>
                <th className="py-2 px-3 whitespace-nowrap">Pending</th>
                <th className="py-2 px-3 whitespace-nowrap">Verified</th>
                <th className="py-2 px-3 whitespace-nowrap">Submitted</th>
                <th className="py-2 px-3 whitespace-nowrap">Approved</th>
                <th className="py-2 px-3 whitespace-nowrap">Rejected</th>
                <th className="py-2 px-3 whitespace-nowrap">Bank Forwarded</th>
                <th className="py-2 px-3 whitespace-nowrap">Loan Disbursed - Phase 1</th>
                <th className="py-2 px-3 whitespace-nowrap">Loan Disbursed - Phase 2</th>
              </tr>
            </thead>
            <tbody>
              {branchStats.length === 0 && (
                <tr><td colSpan={10} className="py-4 text-center text-muted">No branch data yet.</td></tr>
              )}
              {branchStats.map((branch) => (
                <tr key={branch.branch_id} className="border-b border-navy/5">
                  <td className="py-2 pr-4 font-semibold text-navy whitespace-nowrap">{branch.branch_name} ({branch.branch_code})</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.total || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.pending || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.verified || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.submitted || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.approved || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.rejected || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.bank_forwarded || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.loan_disbursed_phase_1 || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{branch.loan_disbursed_phase_2 || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-navy/10 bg-white p-6">
        <h2 className="text-sm font-bold text-navy">Employee Performance</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-left text-xs font-semibold text-muted">
                <th className="py-2 pr-4 whitespace-nowrap">Employee</th>
                <th className="py-2 px-3 whitespace-nowrap">Designation</th>
                <th className="py-2 px-3 whitespace-nowrap">Department</th>
                <th className="py-2 px-3 whitespace-nowrap">Branch</th>
                <th className="py-2 px-3 whitespace-nowrap">Handled</th>
                <th className="py-2 px-3 whitespace-nowrap">Verified</th>
                <th className="py-2 px-3 whitespace-nowrap">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {(empStats?.byEmployee || []).length === 0 && (
                <tr><td colSpan={7} className="py-4 text-center text-muted">No employees yet.</td></tr>
              )}
              {(empStats?.byEmployee || []).map((employee) => (
                <tr key={employee.user_id} className="border-b border-navy/5">
                  <td className="py-2 pr-4 font-semibold text-navy whitespace-nowrap">{employee.name}<span className="ml-1 text-xs text-muted">({employee.login_id})</span></td>
                  <td className="py-2 px-3 text-xs whitespace-nowrap">{employee.designation || "-"}</td>
                  <td className="py-2 px-3 text-xs whitespace-nowrap">{employee.department || "-"}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{employee.branch_name || "-"}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{employee.total_handled || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{employee.verified_count || 0}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{employee.submitted_count || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Recent Activity — FIXED: scrollable container ── */}
      <div className="rounded-2xl border border-navy/10 bg-white p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-navy">Recent Activity</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted">{activity.length} {activity.length === 1 ? "entry" : "entries"}</span>
            <button type="button" onClick={handleClearActivity} disabled={!activity.length || clearingActivity} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50">
              <Trash2 size={13} /> {clearingActivity ? "Clearing..." : "Clear all"}
            </button>
          </div>
        </div>
        <div className="mt-4 max-h-[420px] overflow-y-auto pr-2 scrollbar-light">
          {activity.length === 0 && (
            <p className="text-sm text-muted">No activity yet.</p>
          )}
          <div className="space-y-3">
            {activity.map((a) => (
              <div key={a.id} className="rounded-xl border border-navy/10 bg-offwhite p-3">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-navy">{a.action}</p>
                  <p className="text-xs text-muted">
                    {a.user_name} ·{" "}
                    {new Date(a.created_at).toLocaleString("en-IN")}
                  </p>
                  {a.details && (
                    <p className="mt-0.5 text-xs text-muted">{a.details}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-muted">{label}</p>
        <Icon size={18} className="text-amber" />
      </div>
      <p className="mt-2 text-2xl font-extrabold text-navy">{value}</p>
    </div>
  );
}

/* ── Applications with advanced filters ───────────── */

const EMPTY_FILTERS = {
  search: "",
  status: "",
  branchId: "",
  location: "",
  systemType: "",
  systemSize: "",
  fromDate: "",
  toDate: "",
  sortBy: "created_at",
  sortOrder: "desc",
  name: "",
  partner: "",
  city: "",
  district: "",
  email: "",
  phone: "",
  updatedBy: "",
  salesExecutive: "",
};

const isSalesExecutiveEmployee = (employee) => {
  const isSalesExecutiveTitle = (value) => /^(sr\.?\s*)?sales[\s-]+executive$/i.test(String(value || "").trim());
  return isSalesExecutiveTitle(employee?.designation)
    || isSalesExecutiveTitle(employee?.department);
};

function ApplicationsTab({ initialLocation = "" }) {
  const { user } = useAuth();
  const canDeleteRecords = user?.role === "owner" || isTejashHrEmployee(user);
  const [searchParams, setSearchParams] = useSearchParams();
  const canViewApplications = hasActionPermission(user, "applications", "view");
  const canEditApplications = hasActionPermission(user, "applications", "edit");
  const canDownloadApplications = hasActionPermission(user, "applications", "download");
  const canExportApplications = hasActionPermission(user, "applications", "export");
  const [items, setItems] = useState([]);
  const [locationCounts, setLocationCounts] = useState(null);
  const [totalApplicationCount, setTotalApplicationCount] = useState(null);
  const [applicationStatusCounts, setApplicationStatusCounts] = useState({});
  const [branches, setBranches] = useState([]);
  const [updateEmployees, setUpdateEmployees] = useState([]);
  const salesExecutiveEmployees = updateEmployees.filter(isSalesExecutiveEmployee);
  const [applicationPartnerOptions, setApplicationPartnerOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(() => ({ ...EMPTY_FILTERS, location: initialLocation }));
  const previousInitialLocation = useRef(initialLocation);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const listRequestId = useRef(0);
  const limit = 20;

  useEffect(() => {
    if (previousInitialLocation.current === initialLocation) return;
    previousInitialLocation.current = initialLocation;
    setFilters((previous) => ({ ...previous, location: initialLocation }));
    setPage(1);
  }, [initialLocation]);

  // Load branches once for the branch filter dropdown
  useEffect(() => {
    if (user?.role !== "owner" && !isHrEmployee(user) && !(user?.permissions || []).includes("branches")) return;
    (async () => {
      try {
        const res = await listBranches();
        setBranches(res.data.items || []);
      } catch (err) {
        console.error(err);
      }
    })();
  }, [user]);

  useEffect(() => {
    let active = true;
    listUsers({ role: "employee" })
      .then((res) => { if (active) setUpdateEmployees(res.data.items || []); })
      .catch((err) => console.error("Could not load employees for the updater filter.", err));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!(user?.role === "owner" || isHrEmployee(user) || hasActionPermission(user, "partners", "view"))) return undefined;
    let active = true;
    (async () => {
      try {
        const partnerLocation = initialLocation === "kolkata" ? "west_bengal" : initialLocation === "odisha" ? "odisha" : "";
        const locationQuery = partnerLocation ? `&location=${encodeURIComponent(partnerLocation)}` : "";
        const firstPage = await apiFetch(`/admin/partners?limit=100&page=1${locationQuery}`);
        const allPartners = [...(firstPage.data.items || [])];
        const pageCount = Number(firstPage.data.pages || 1);
        if (pageCount > 1) {
          const remainingPages = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) =>
            apiFetch(`/admin/partners?limit=100&page=${index + 2}${locationQuery}`)
          ));
          remainingPages.forEach((response) => allPartners.push(...(response.data.items || [])));
        }
        const roleOrder = { super_vendor: 0, vendor: 1, sub_vendor: 2, sub_vendor_commission: 2, dealer: 3 };
        const roleLabels = { super_vendor: "Super-vendor", vendor: "Vendor", sub_vendor: "Sub-vendor", sub_vendor_commission: "Sub-vendor", dealer: "Dealer" };
        const options = allPartners.flatMap((partner) => {
          const role = String(partner.partner_type || "").toLowerCase();
          if (!roleLabels[role]) return [];
          const names = [...new Set([partner.company_name, partner.contact_name].map((name) => String(name || "").trim()).filter(Boolean))];
          return names.map((name) => ({ value: name, label: `${name} — ${roleLabels[role]} · ${Number(partner.application_count || 0)} applications`, roleOrder: roleOrder[role] }));
        });
        const uniqueOptions = [...new Map(options.map((option) => [`${option.value.toLowerCase()}|${option.label.split(" — ").pop()}`, option])).values()]
          .sort((left, right) => left.roleOrder - right.roleOrder || left.value.localeCompare(right.value));
        const roleOptions = partnerLocation ? [] : [
          { value: "type:vendor", label: "All Vendors", roleOrder: -1 },
          { value: "type:sub_vendor", label: "All Sub-vendors", roleOrder: -1 },
          { value: "type:super_vendor", label: "All Super-vendors", roleOrder: -1 },
        ];
        if (active) setApplicationPartnerOptions([...roleOptions, ...uniqueOptions]);
      } catch (error) {
        console.error("Could not load partners for the application filter.", error);
      }
    })();
    return () => { active = false; };
  }, [user, initialLocation]);

  const load = async (p = page, overrideFilters) => {
    const requestId = ++listRequestId.current;
    setLoading(true);
    const f = overrideFilters || filters;
    try {
      const params = { page: p, limit };
      if (f.search) params.search = f.search;
      if (f.name) params.name = f.name;
      if (f.partner?.startsWith("type:")) params.partnerType = f.partner.slice("type:".length);
      else if (f.partner) params.partner = f.partner;
      if (f.email) params.email = f.email;
      if (f.phone) params.phone = f.phone;
      if (f.city) params.city = f.city;
      if (f.district) params.district = f.district;
      if (f.updatedBy) params.updatedBy = f.updatedBy;
      if (f.salesExecutive) params.salesExecutive = f.salesExecutive;
      if (f.status) params.status = f.status;
      if (f.branchId) params.branchId = f.branchId;
      if (f.location) params.location = f.location;
      if (f.systemType) params.systemType = f.systemType;
      if (f.systemSize) params.systemSize = f.systemSize;
      if (f.fromDate) params.fromDate = f.fromDate;
      if (f.toDate) params.toDate = f.toDate;
      if (f.sortBy) params.sortBy = f.sortBy;
      if (f.sortOrder) params.sortOrder = f.sortOrder;

      const res = await listApplications(params);
      if (requestId !== listRequestId.current) return;
      setItems(res.data.items || []);
      setTotalPages(res.data.pages || 1);
    } catch (err) {
      console.error(err);
    } finally {
      if (requestId === listRequestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    load(1);
    // eslint-disable-next-line
  }, [filters]);

  useEffect(() => {
    let active = true;
    setLocationCounts(null);
    setTotalApplicationCount(null);
    setApplicationStatusCounts({});
    const statsParams = new URLSearchParams();
    if (filters.branchId) statsParams.set("branchId", filters.branchId);
    if (filters.location) statsParams.set("location", filters.location);
    if (filters.partner?.startsWith("type:")) statsParams.set("partnerType", filters.partner.slice("type:".length));
    else if (filters.partner) statsParams.set("partner", filters.partner);
    if (filters.updatedBy) statsParams.set("updatedBy", filters.updatedBy);
    if (filters.salesExecutive) statsParams.set("salesExecutive", filters.salesExecutive);
    if (filters.status) statsParams.set("status", filters.status);
    if (filters.systemType) statsParams.set("systemType", filters.systemType);
    if (filters.systemSize) statsParams.set("systemSize", filters.systemSize);
    if (filters.fromDate) statsParams.set("fromDate", filters.fromDate);
    if (filters.toDate) statsParams.set("toDate", filters.toDate);
    if (filters.search) statsParams.set("search", filters.search);
    if (filters.name) statsParams.set("name", filters.name);
    if (filters.email) statsParams.set("email", filters.email);
    if (filters.phone) statsParams.set("phone", filters.phone);
    if (filters.city) statsParams.set("city", filters.city);
    if (filters.district) statsParams.set("district", filters.district);
    const statsQuery = statsParams.size ? `?${statsParams}` : "";
    apiFetch(`/applications/stats/overview${statsQuery}`)
      .then((res) => { if (active) { setLocationCounts(res.data.byLocation || null); setTotalApplicationCount(Number(res.data.total || 0)); setApplicationStatusCounts(res.data.byStatus || {}); } })
      .catch((err) => console.error(err));
    return () => { active = false; };
  }, [filters.branchId, filters.location, filters.partner, filters.updatedBy, filters.salesExecutive, filters.status, filters.systemType, filters.systemSize, filters.fromDate, filters.toDate, filters.search, filters.name, filters.email, filters.phone, filters.city, filters.district, user?.role, user?.designation, user?.department]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters({ ...EMPTY_FILTERS, location: initialLocation });
  };

  const activeFilterCount = Object.entries(filters).filter(
    ([k, v]) =>
      v !== "" &&
      v !== EMPTY_FILTERS[k]
  ).length;
  const hasCustomerSideBankForwardAccess = user?.role === "owner" || isHrEmployee(user)
    || (Array.isArray(user?.actionPermissions?.applications?.statusUpdates)
      && normalizeApplicationStatusPermissionValues(user.actionPermissions.applications.statusUpdates).includes("customer_side_bank_forward"));
  const visibleApplicationFilterStatusOptions = (user?.role === "owner" || isHrEmployee(user)
    ? APPLICATION_STATUSES
    : getApplicationUpdateStatusOptions(user))
    .filter((status) => status.value !== "customer_side_bank_forward" || hasCustomerSideBankForwardAccess);
  const applicationStatusCountAliases = {
    customer_side_bank_forward: ["customer_side_bank_forward", "vendor_side_bank_forward"],
    customer_side_bank_forward_pending: ["customer_side_bank_forward_pending", "vendor_side_pending_for_bank_forward"],
    consumer_login_submitted_to_govt_portal: ["consumer_login_submitted_to_govt_portal", "submitted_to_govt"],
  };
  const applicationStatusOptionsWithCounts = [
    ...visibleApplicationFilterStatusOptions.map((status) => ({
      ...status,
      count: (applicationStatusCountAliases[status.value] || [status.value])
        .reduce((total, value) => total + Number(applicationStatusCounts[value] || 0), 0),
    })),
    { value: "status_not_set", label: "Status Not Set", count: Number(applicationStatusCounts.status_not_set || 0) },
  ];
  const assignedApplicationStatuses = user?.role === "employee"
    ? isHrEmployee(user)
      ? APPLICATION_STATUSES.map((status) => status.value)
      : Array.isArray(user?.actionPermissions?.applications?.statusUpdates)
        ? [...new Set([...normalizeApplicationStatusPermissionValues(user.actionPermissions.applications.statusUpdates), ...EMPLOYEE_WIDE_APPLICATION_STATUS_VALUES])]
        : EMPLOYEE_WIDE_APPLICATION_STATUS_VALUES
    : null;
  const roleScopedCards = user?.role === "employee" && !isHrEmployee(user)
    ? [
      ...APPLICATION_STATUSES.filter((status) => status.value !== "customer_side_bank_forward_pending"
        && !LOAN_DISBURSED_PERMISSION_STATUSES.includes(status.value)
        && assignedApplicationStatuses.includes(status.value)).map((status) => ({
      label: status.value === "pending"
        ? "New Customer Application"
        : status.value === "consumer_login_submitted_to_govt_portal"
          ? "Submitted to Government Portal"
          : status.label,
      value: status.value === "consumer_login_submitted_to_govt_portal"
        ? Number(applicationStatusCounts.consumer_login_submitted_to_govt_portal || 0) + Number(applicationStatusCounts.submitted_to_govt || 0)
        : Number(applicationStatusCounts[status.value] || 0),
      })),
      ...(LOAN_DISBURSED_PERMISSION_STATUSES.some((status) => assignedApplicationStatuses.includes(status)) ? [{
        label: "Loan Disbursed",
        value: LOAN_DISBURSED_PERMISSION_STATUSES
          .filter((status) => assignedApplicationStatuses.includes(status))
          .reduce((total, status) => total + Number(applicationStatusCounts[status] || 0), 0),
      }] : []),
    ]
    : null;
  const showRegionalStatusCards = ["kolkata", "west_bengal", "odisha", "orissa", "udisa", "odisa", "assam", "uttar_pradesh", "maharashtra"].includes(String(initialLocation || "").toLowerCase())
    && (user?.role === "owner" || isHrEmployee(user));
  const regionalCardCoveredStatuses = new Set([
    "pending", "verified", "consumer_login_submitted_to_govt_portal", "submitted_to_govt",
    "vendor_side_quotation_agreement_pending", "electricity_bill_name_mismatch",
    "electricity_bill_mismatch_ownership_transfer", "electricity_bill_ownership_transfer_customer_side_on_process",
    "electricity_bill_ownership_transfer_completed_successfully", "customer_not_interested", "rejected",
    "customer_side_bank_forward", "vendor_side_bank_forward", "customer_side_documents_issue", "bank_reject",
    "bank_loan_approved_customer_denied",
    "loan_disbursed_successfully_phase_1", "loan_disbursed_phase_2", "customer_full_loan_amount_disbursed",
  ]);
  const additionalRegionalStatusCards = Object.entries(applicationStatusCounts)
    .filter(([status, count]) => status !== "loan_visible"
      && (hasCustomerSideBankForwardAccess || !["customer_side_bank_forward", "vendor_side_bank_forward"].includes(status))
      && Number(count || 0) > 0 && !regionalCardCoveredStatuses.has(status))
    .map(([status, count]) => [
      String(status || "").trim() ? applicationStatusLabel(status) : "Status Not Set",
      Number(count),
      `status-${status || "not-set"}`,
    ]);

  return (
    <div className="space-y-4">
      {initialLocation ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {(roleScopedCards || [
          [`Total Applications - ${locationLabel(initialLocation)}`, Number(totalApplicationCount || 0), "total-applications"],
          ["New Customer Application", Number(applicationStatusCounts.pending || 0)],
          ["Verified", Number(applicationStatusCounts.verified || 0)],
          ["Submitted to Government Portal", Number(applicationStatusCounts.consumer_login_submitted_to_govt_portal || 0) + Number(applicationStatusCounts.submitted_to_govt || 0)],
          ...(showRegionalStatusCards ? [
            ["Vendor Side - Quotation & Agreement Pending", Number(applicationStatusCounts.vendor_side_quotation_agreement_pending || 0)],
            ["Electricity Bill - Name Mismatch", Number(applicationStatusCounts.electricity_bill_name_mismatch || 0)],
            ["Electricity Bill - Ownership Transfer", Number(applicationStatusCounts.electricity_bill_mismatch_ownership_transfer || 0) + Number(applicationStatusCounts.electricity_bill_ownership_transfer_customer_side_on_process || 0) + Number(applicationStatusCounts.electricity_bill_ownership_transfer_completed_successfully || 0)],
            ["Customer Not Interested", Number(applicationStatusCounts.customer_not_interested || 0)],
            ["Rejected", Number(applicationStatusCounts.rejected || 0)],
          ] : []),
          ...(hasCustomerSideBankForwardAccess ? [["Customer Side - Bank Forward", Number(applicationStatusCounts.customer_side_bank_forward || 0) + Number(applicationStatusCounts.vendor_side_bank_forward || 0)]] : []),
          ["Customer Side - Documents Issue", Number(applicationStatusCounts.customer_side_documents_issue || 0)],
          ["Bank Rejected", Number(applicationStatusCounts.bank_reject || 0)],
          ["Bank Loan Approved - Customer Denied", Number(applicationStatusCounts.bank_loan_approved_customer_denied || 0)],
          ["Bank Loan Approved - Bank Denied", Number(applicationStatusCounts.bank_loan_approved_bank_denied || 0)],
          ["Bank Loan Approved - Bank Received Documents - On Process", Number(applicationStatusCounts.bank_loan_approved_bank_received_documents_on_process || 0)],
          ["Loan Disbursed", Number(applicationStatusCounts.loan_disbursed_successfully_phase_1 || 0) + Number(applicationStatusCounts.loan_disbursed_phase_2 || 0) + Number(applicationStatusCounts.customer_full_loan_amount_disbursed || 0)],
          ...additionalRegionalStatusCards,
        ]).map((card) => {
          const [label, value, key] = Array.isArray(card) ? card : [card.label, card.value, card.label];
          return <div key={key || label} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-navy">{Number(value || 0)}</p></div>;
        })}
      </div> : roleScopedCards ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {roleScopedCards.map(({ label, value }) => <div key={label} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-navy">{Number(value || 0)}</p></div>)}
      </div> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">Total Applications</p><p className="mt-2 text-2xl font-extrabold text-navy">{totalApplicationCount ?? "—"}</p></div>
        {[["Odisha Applications", "odisha"], ["West Bengal Applications", "west_bengal"], ["Assam Applications", "assam"], ["Uttar Pradesh Applications", "uttar_pradesh"], ["Maharashtra Applications", "maharashtra"]].map(([label, key]) => <div key={key} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-navy">{locationCounts?.[key] ?? "—"}</p></div>)}
        <div className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">Customer Side - Documents Issue</p><p className="mt-2 text-2xl font-extrabold text-navy">{Number(applicationStatusCounts.customer_side_documents_issue || 0)}</p></div>
      </div>}
      {/* Top search + filter toggle */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(1, { ...filters, search: e.currentTarget.value })}
            placeholder="Search by name, phone, or application no."
            className="w-full rounded-lg border border-navy/15 py-2.5 pl-9 pr-3.5 text-sm focus:border-amber focus:outline-none"
          />
        </div>
        <button
          onClick={() => setShowFilters((v) => !v)}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold transition-colors ${
            showFilters || activeFilterCount > 0
              ? "border-amber bg-amber-soft text-navy"
              : "border-navy/15 bg-white text-navy hover:border-amber"
          }`}
        >
          <Filter size={14} />
          Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-amber px-2 text-xs font-bold text-navy">
              {activeFilterCount}
            </span>
          )}
        </button>
        <button
          onClick={async () => {
            await load(1);
            const statsParams = new URLSearchParams();
            if (filters.branchId) statsParams.set("branchId", filters.branchId);
            if (filters.location) statsParams.set("location", filters.location);
            if (filters.partner?.startsWith("type:")) statsParams.set("partnerType", filters.partner.slice("type:".length));
            else if (filters.partner) statsParams.set("partner", filters.partner);
            if (filters.updatedBy) statsParams.set("updatedBy", filters.updatedBy);
            if (filters.salesExecutive) statsParams.set("salesExecutive", filters.salesExecutive);
            if (filters.status) statsParams.set("status", filters.status);
            if (filters.systemType) statsParams.set("systemType", filters.systemType);
            if (filters.systemSize) statsParams.set("systemSize", filters.systemSize);
            if (filters.fromDate) statsParams.set("fromDate", filters.fromDate);
            if (filters.toDate) statsParams.set("toDate", filters.toDate);
            if (filters.search) statsParams.set("search", filters.search);
            if (filters.name) statsParams.set("name", filters.name);
            if (filters.email) statsParams.set("email", filters.email);
            if (filters.phone) statsParams.set("phone", filters.phone);
            if (filters.city) statsParams.set("city", filters.city);
            if (filters.district) statsParams.set("district", filters.district);
            const statsQuery = statsParams.size ? `?${statsParams}` : "";
            const statsRes = await apiFetch(`/applications/stats/overview${statsQuery}`);
            setLocationCounts(statsRes.data.byLocation || null);
            setTotalApplicationCount(Number(statsRes.data.total || 0));
            setApplicationStatusCounts(statsRes.data.byStatus || {});
          }}
          className="rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-light"
        >
          Refresh
        </button>
        {canExportApplications && <button onClick={async () => {
          try {
            const exportFilters = { ...filters };
            if (exportFilters.partner?.startsWith("type:")) {
              exportFilters.partnerType = exportFilters.partner.slice("type:".length);
              delete exportFilters.partner;
            }
            const params = new URLSearchParams(Object.entries(exportFilters).filter(([, value]) => value !== ""));
            await downloadCsvExport(`/applications/export.csv?${params}`, "applications.csv");
          } catch (error) { window.alert(error.message || "Could not download applications."); }
        }} className="inline-flex items-center gap-2 rounded-lg border border-amber bg-white px-4 py-2.5 text-sm font-bold text-navy hover:bg-amber-soft"><Download size={15} /> Download Excel</button>}
        {canViewApplications && <button onClick={() => setSearchParams({ section: "application-forward-history", historyReturn: searchParams.get("section") || (initialLocation === "odisha" ? "applications-odisha" : initialLocation === "kolkata" ? "applications-kolkata" : "applications") })} className="inline-flex items-center gap-2 rounded-lg border border-amber bg-white px-4 py-2.5 text-sm font-bold text-navy hover:bg-amber-soft"><Clock3 size={15} /> History</button>}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="rounded-2xl border border-navy/10 bg-white p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <FilterInput label="Name" value={filters.name} onChange={(v) => updateFilter("name", v)} />
            {(user?.role === "owner" || isHrEmployee(user) || hasActionPermission(user, "partners", "view")) && <SearchableFilterSelect label="Partner" value={filters.partner} onChange={(v) => updateFilter("partner", v)} options={applicationPartnerOptions} placeholder={initialLocation === "odisha" ? "Odisha partners" : initialLocation ? "West Bengal partners" : "All partners"} searchPlaceholder="Search vendor or partner name..." />}
            {(user?.role === "owner" || isHrEmployee(user)) && <SearchableFilterSelect label="Updated by employee" value={filters.updatedBy} onChange={(v) => updateFilter("updatedBy", v)} options={updateEmployees.map((employee) => ({ value: String(employee.id), label: employee.name }))} placeholder="All employees" searchPlaceholder="Search employee name..." />}
            {(user?.role === "owner" || isHrEmployee(user)) && <SearchableFilterSelect label="Sales Executive" value={filters.salesExecutive} onChange={(v) => updateFilter("salesExecutive", v)} options={[...new Map(salesExecutiveEmployees.filter((employee) => employee.name).map((employee) => [employee.name.trim().toLowerCase(), employee.name.trim()])).values()].map((name) => ({ value: name, label: name }))} placeholder="All Sales Executives" searchPlaceholder="Search Sales Executive..." />}
            <FilterInput label="Email" value={filters.email} onChange={(v) => updateFilter("email", v)} />
            <FilterInput label="Phone Number" value={filters.phone} onChange={(v) => updateFilter("phone", v)} />
            <SearchableFilterSelect
              label="Status"
              value={filters.status}
              onChange={(v) => updateFilter("status", v)}
              options={applicationStatusOptionsWithCounts}
              placeholder="All statuses"
              placeholderCount={totalApplicationCount}
            />

            {(user?.role === "owner" || isHrEmployee(user)) && <SearchableFilterSelect
              label="Branch"
              value={filters.branchId}
              onChange={(v) => updateFilter("branchId", v)}
              options={branches.map((b) => ({
                value: String(b.id),
                label: `${b.name} (${b.code})`,
              }))}
              placeholder="All branches"
              searchPlaceholder="Search branch name or code..."
            />}

            <SearchableFilterSelect
              label="Location"
              value={filters.location}
              onChange={(v) => updateFilter("location", v)}
              options={initialLocation
                ? [{ value: initialLocation, label: locationLabel(initialLocation) }]
                : SERVICE_LOCATIONS.map(({ key, label }) => ({ value: key, label }))}
              placeholder="All locations"
              searchPlaceholder="Search location..."
            />

            <FilterInput label="City" value={filters.city} onChange={(v) => updateFilter("city", v)} />
            <FilterInput label="District" value={filters.district} onChange={(v) => updateFilter("district", v)} />
            {user?.role === "employee" && !isHrEmployee(user) && <FilterInput label="Partner / Vendor / Sub-vendor" value={filters.partner} onChange={(v) => updateFilter("partner", v)} />}

            <FilterSelect
              label="System Type"
              value={filters.systemType}
              onChange={(v) => updateFilter("systemType", v)}
              options={[
                { value: "on-grid", label: "On-Grid" },
                { value: "hybrid", label: "Hybrid" },
              ]}
              placeholder="All types"
            />

            <FilterSelect
              label="System Size"
              value={filters.systemSize}
              onChange={(v) => updateFilter("systemSize", v)}
              options={[
                { value: "1kw", label: "1 kW" },
                { value: "2kw", label: "2 kW" },
                { value: "3kw", label: "3 kW" },
              ]}
              placeholder="All sizes"
            />

            <FilterSelect
              label="Sort By"
              value={filters.sortBy}
              onChange={(v) => updateFilter("sortBy", v)}
              options={[
                { value: "created_at", label: "Date Created" },
                { value: "updated_at", label: "Last Updated" },
                { value: "full_name", label: "Applicant Name" },
                { value: "status", label: "Status" },
                { value: "super_vendor_name", label: "Super-vendor" },
                { value: "vendor_name", label: "Vendor" },
                { value: "sub_vendor_name", label: "Sub-vendor" },
                { value: "dealer_name", label: "Dealer" },
                { value: "sales_executive_name", label: "Sales Executive" },
              ]}
              placeholder="Sort by"
            />

            <FilterSelect
              label="Sort Order"
              value={filters.sortOrder}
              onChange={(v) => updateFilter("sortOrder", v)}
              options={[
                { value: "desc", label: "Newest / Z→A" },
                { value: "asc", label: "Oldest / A→Z" },
              ]}
              placeholder="Order"
            />

            <FilterInput
              label="From Date"
              type="date"
              value={filters.fromDate}
              onChange={(v) => updateFilter("fromDate", v)}
            />

            <FilterInput
              label="To Date"
              type="date"
              value={filters.toDate}
              onChange={(v) => updateFilter("toDate", v)}
            />
          </div>

          <div className="mt-4 flex justify-end">
            <button
              onClick={resetFilters}
              className="flex items-center gap-2 rounded-lg border border-navy/15 px-4 py-2 text-xs font-semibold text-navy hover:border-red-400 hover:text-red-600"
            >
              <RotateCcw size={13} />
              Reset Filters
            </button>
          </div>
        </motion.div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-amber" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-navy/10 bg-white p-6 text-center text-sm text-muted">
          No applications found with these filters.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-navy/10 bg-white">
            <table className="w-full min-w-[1450px] text-sm">
              <thead>
                <tr className="border-b border-navy/10 text-left text-xs font-semibold text-muted">
                  <th className="p-3 whitespace-nowrap">App No</th>
                  <th className="p-3 whitespace-nowrap">Created</th>
                  <th className="p-3 whitespace-nowrap">Name</th>
                  <th className="p-3 whitespace-nowrap">Phone</th>
                  <th className="p-3 whitespace-nowrap">Location</th>
                  <th className="p-3 whitespace-nowrap">Branch</th>
                  <th className="p-3 whitespace-nowrap">City</th>
                  <th className="p-3 whitespace-nowrap">District</th>
                  <th className="p-3 whitespace-nowrap">Super Vendor</th>
                  <th className="p-3 whitespace-nowrap">Vendor</th>
                  <th className="p-3 whitespace-nowrap">Sub Vendor</th>
                  <th className="p-3 whitespace-nowrap">Sales Executive</th>
                  <th className="p-3 whitespace-nowrap">System</th>
                  <th className="p-3 whitespace-nowrap">Status</th>
                  <th className="p-3 whitespace-nowrap">Updated By / At</th>
                  <th className="p-3 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} className="border-b border-navy/5">
                    <td className="p-3 font-mono text-xs text-navy whitespace-nowrap">
                      {a.application_no}
                    </td>
                    <td className="p-3 text-xs text-muted whitespace-nowrap">
                      {formatDateTime(a.created_at)}
                    </td>
                    <td className="p-3 font-semibold text-navy whitespace-nowrap">
                      {a.full_name}
                    </td>
                    <td className="p-3 whitespace-nowrap">{a.phone_number}</td>
                    <td className="p-3 text-xs whitespace-nowrap">{formatApplicationLocation(a.location)}</td>
                    <td className="p-3 text-xs whitespace-nowrap">{a.branch_name ? a.branch_name.replace(/\bKolkata\b/gi, "West Bengal") : "-"}</td>
                    <td className="p-3 text-xs whitespace-nowrap">{a.city || "-"}</td>
                    <td className="p-3 text-xs whitespace-nowrap">{a.district || "-"}</td>
                    <td className="p-3 text-xs whitespace-nowrap">{a.super_vendor_name || "-"}</td>
                    <td className="p-3 text-xs whitespace-nowrap">{a.vendor_name || "-"}</td>
                    <td className="p-3 text-xs whitespace-nowrap">{a.sub_vendor_name || "-"}</td>
                    <td className="p-3 text-xs whitespace-nowrap">{a.sales_executive_name || "-"}</td>
                    <td className="p-3 text-xs capitalize whitespace-nowrap">
                      {a.system_size} · {a.system_type}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {a.last_updated_by_name ? <StatusBadge status={a.status} isApplicationRow /> : null}
                    </td>
                    <td className="p-3 text-xs text-muted whitespace-nowrap">
                      {a.last_updated_by_name ? <><span className="block font-semibold text-navy">{a.last_updated_by_name}</span>{formatDateTime(a.last_updated_by_at)}</> : "Not edited"}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {canViewApplications && <Link
                        to={`${user?.role === "employee" ? "/employee" : "/admin"}/applications/${a.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber hover:underline"
                      >
                        <Eye size={14} /> View
                      </Link>}
                      {canEditApplications && <Link
                        to={`${user?.role === "employee" ? "/employee" : "/admin"}/applications/${a.id}`}
                        className="ml-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        <Pencil size={14} /> Edit
                      </Link>}
                      {canDownloadApplications && <button onClick={() => downloadApplicationPdf(a.id)} className="ml-3 inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline"><Download size={14} /> Download</button>}
                      {canDeleteRecords && <OwnerTrashButton type="applications" id={a.id} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => {
                  const p = Math.max(1, page - 1);
                  setPage(p);
                  load(p);
                }}
                disabled={page === 1}
                className="rounded-lg border border-navy/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-xs text-muted">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => {
                  const p = Math.min(totalPages, page + 1);
                  setPage(p);
                  load(p);
                }}
                disabled={page === totalPages}
                className="rounded-lg border border-navy/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FilterInput({ label, value, onChange, type = "text", placeholder = "" }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-navy/70">
        {label}
      </span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-navy/15 px-3 py-2 text-sm focus:border-amber focus:outline-none"
      />
    </label>
  );
}

function SearchableFilterSelect({ label, value, onChange, options, placeholder, placeholderCount, searchPlaceholder = "Search statuses..." }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef(null);
  const selected = options.find((option) => option.value === value);
  const visibleOptions = options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()));

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <span className="mb-1.5 block text-xs font-semibold text-navy/70">{label}</span>
      <button type="button" aria-expanded={open} onClick={() => { setOpen((current) => !current); setSearch(""); }} className="flex w-full items-center justify-between rounded-lg border border-navy/15 bg-white px-3 py-2 text-left text-sm focus:border-amber focus:outline-none">
        <span className={"flex min-w-0 items-center gap-2 " + (selected ? "text-navy" : "text-muted")}><span className="truncate">{selected ? selected.label + (selected.count !== undefined ? " (" + selected.count + ")" : "") : placeholder}</span>{!selected && placeholderCount !== undefined && <span className="shrink-0 rounded-full bg-amber-soft px-2 py-0.5 text-xs font-bold text-navy">{Number(placeholderCount || 0)}</span>}</span>
        <ChevronDown size={16} className="ml-2 shrink-0 text-muted" />
      </button>
      {open && <div className="absolute z-30 mt-1 max-h-72 w-full overflow-hidden rounded-xl border border-navy/15 bg-white shadow-xl">
        <div className="border-b border-navy/10 p-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
            <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder={searchPlaceholder} className="w-full rounded-lg border border-navy/15 py-2 pl-8 pr-3 text-sm outline-none focus:border-amber" />
          </div>
        </div>
        <div className="max-h-56 overflow-y-auto p-1">
          <button type="button" onClick={() => { onChange(""); setOpen(false); }} className={"flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-amber-soft " + (!value ? "bg-amber-soft font-semibold text-navy" : "text-navy")}><span>{placeholder}</span>{placeholderCount !== undefined && <span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-bold text-navy">{Number(placeholderCount || 0)}</span>}</button>
          {visibleOptions.map((option) => <button key={option.value} type="button" onClick={() => { onChange(option.value); setOpen(false); }} className={"flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-amber-soft " + (value === option.value ? "bg-amber-soft font-semibold text-navy" : "text-navy")}><span>{option.label}</span>{option.count !== undefined && <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-navy">{Number(option.count || 0)}</span>}</button>)}
          {visibleOptions.length === 0 && <p className="px-3 py-3 text-sm text-muted">No matching statuses.</p>}
        </div>
      </div>}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, placeholder }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-navy/70">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-sm focus:border-amber focus:outline-none"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "medium" }) : "-";
}

function StatusBadge({ status, isPartner = false, isApplicationRow = false }) {
  const styles = {
    pending: "bg-amber-50 text-amber-700",
    under_review: "bg-blue-50 text-blue-700",
    verified: "bg-green-50 text-green-700",
    submitted_to_govt: "bg-indigo-50 text-indigo-700",
    approved: "bg-emerald-50 text-emerald-700",
    active: "bg-emerald-50 text-emerald-700",
    inactive: "bg-slate-100 text-slate-700",
    installed: "bg-emerald-100 text-emerald-800",
    rejected: "bg-red-50 text-red-700",
    draft: "bg-slate-100 text-slate-700",
    new: "bg-amber-50 text-amber-700",
    reviewed: "bg-blue-50 text-blue-700",
    shortlisted: "bg-indigo-50 text-indigo-700",
    onboarded: "bg-emerald-50 text-emerald-700",
    rewarded: "bg-emerald-50 text-emerald-700",
    interview: "bg-indigo-50 text-indigo-700",
    interview_scheduled: "bg-indigo-50 text-indigo-700",
    review: "bg-blue-50 text-blue-700",
    rehired: "bg-emerald-50 text-emerald-700",
    terminated: "bg-red-50 text-red-700",
    resigned: "bg-orange-50 text-orange-700",
    on_leave: "bg-amber-50 text-amber-700",
    salary_success: "bg-emerald-50 text-emerald-700",
    hired: "bg-emerald-50 text-emerald-700",
    contacted: "bg-blue-50 text-blue-700",
    converted: "bg-emerald-50 text-emerald-700",
    closed: "bg-slate-100 text-slate-700",
  };
  const labels = {
    pending: "Pending",
    under_review: "Under Review",
    verified: "Verified",
    submitted_to_govt: "Submitted",
    re_submitted_to_govt_portal: "Re - Submitted to Government Portal",
    approved: "Approved",
    active: "Active",
    inactive: "Inactive",
    installed: "Installed",
    rejected: "Rejected",
    draft: "Draft",
    new: "New",
    reviewed: "Reviewed",
    stock_forwarded_to_customer_home: "Stock Forwarded to Customer Home",
    shortlisted: "Shortlisted",
    onboarded: "Onboarded",
    rewarded: "Rewarded",
    terminated: "Terminated",
    resigned: "Resigned",
    on_leave: "On Leave",
    salary_success: "Salary Success",
    interview: "Interview",
    interview_scheduled: "Interview Scheduled",
    review: "Review",
    rehired: "Re-Hired",
    hired: "Hired",
    contacted: "Contacted",
    converted: "Converted",
    closed: "Closed",
  };
  Object.assign(labels, Object.fromEntries(INSTALLATION_STATUSES.map(({ value, label }) => [value, label])));
  if (isPartner && status === "new") labels.new = "Submitted";
  if (isPartner && status === "reviewed") labels.reviewed = "Under Review";
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {isApplicationRow && status === "pending" ? "Pending" : labels[status] || applicationStatusLabel(status)}
    </span>
  );
}

/* ── Employees ────────────────────────────────────── */

function EmployeesTab() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const isHr = isHrEmployee(user);
  const canEditEmployees = isOwner || isHr;
  const canManageEmployeeAccounts = isOwner || isHr;
  const [users, setUsers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [salaryEmployee, setSalaryEmployee] = useState(null);
  const [trackingEmployee, setTrackingEmployee] = useState(null);
  const [idCardEmployee, setIdCardEmployee] = useState(null);
  const [certificateEmployee, setCertificateEmployee] = useState(null);
  const [credentials, setCredentials] = useState(null);
  const [search, setSearch] = useState("");
  const listRequestId = useRef(0);
  const [showFilters, setShowFilters] = useState(false);
  const [branchFilter, setBranchFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [phoneFilter, setPhoneFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [customStatuses, setCustomStatuses] = useState([]);
  const [statusRoles, setStatusRoles] = useState([]);
  const [newStatusLabel, setNewStatusLabel] = useState("");
  const [newStatusRoleName, setNewStatusRoleName] = useState("");
  const [newStatusRoleValues, setNewStatusRoleValues] = useState([]);
  const [savingStatusConfig, setSavingStatusConfig] = useState(false);
  const [statusConfigError, setStatusConfigError] = useState("");

  const loadStatusConfig = async () => {
    try {
      const response = await getApplicationStatusConfig();
      setCustomStatuses(response.data?.statuses || []);
      setStatusRoles(response.data?.roles || []);
    } catch (err) {
      setStatusConfigError(err.message);
    }
  };

  const load = async (searchValue = search) => {
    const requestId = ++listRequestId.current;
    setLoading(true);
    try {
      const [u, b] = await Promise.allSettled([listUsers({ role: "employee", search: searchValue.trim() }), listBranches()]);
      if (requestId !== listRequestId.current) return;
      if (u.status === "fulfilled") setUsers(u.value.data.items || []);
      else throw u.reason;
      setBranches(b.status === "fulfilled" ? b.value.data.items || [] : []);
    } catch (err) {
      console.error(err);
    } finally {
      if (requestId === listRequestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search]);

  useEffect(() => { loadStatusConfig(); }, []);

  const saveCustomStatus = async (event) => {
    event.preventDefault();
    setSavingStatusConfig(true);
    setStatusConfigError("");
    try {
      await createApplicationCustomStatus(newStatusLabel);
      setNewStatusLabel("");
      await loadStatusConfig();
    } catch (err) { setStatusConfigError(err.message); }
    finally { setSavingStatusConfig(false); }
  };

  const saveStatusRole = async (event) => {
    event.preventDefault();
    setSavingStatusConfig(true);
    setStatusConfigError("");
    try {
      await createApplicationStatusRole(newStatusRoleName, newStatusRoleValues);
      setNewStatusRoleName("");
      setNewStatusRoleValues([]);
      await loadStatusConfig();
    } catch (err) { setStatusConfigError(err.message); }
    finally { setSavingStatusConfig(false); }
  };

  const handleResetPassword = async (u) => {
    if (!confirm(`Reset password for ${u.name}?`)) return;
    try {
      const res = await resetEmployeePassword(u.id);
      const pw = res.data?.generatedPassword;
      setCredentials({
        userId: u.user_id,
        email: u.email,
        password: pw,
      });
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleStatus = async (u) => {
    const newStatus = u.status === "active" ? "suspended" : "active";
    try {
      await setUserStatus(u.id, newStatus);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRejectEmployee = async (u) => {
    if (!confirm(`Reject ${u.name}'s employee account? They will no longer be able to sign in.`)) return;
    try {
      await setUserStatus(u.id, "rejected");
      await load();
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredUsers = applyDateSort(users.filter((u) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [u.name, u.email, u.user_id, u.designation, u.department, u.branch_name, u.branch_code]
      .some((value) => String(value || "").toLowerCase().includes(term));
    return matchesSearch && (!nameFilter || String(u.name || "").toLowerCase().includes(nameFilter.trim().toLowerCase())) && (!emailFilter || String(u.email || "").toLowerCase().includes(emailFilter.trim().toLowerCase())) && (!phoneFilter || String(u.phone || "").toLowerCase().includes(phoneFilter.trim().toLowerCase())) && (!branchFilter || String(u.branch_id) === branchFilter) && (!locationFilter || (u.city || u.state) === locationFilter) && (!statusFilter || u.status === statusFilter);
  }), { fromDate, toDate, sortBy, sortOrder });
  const activeFilterCount = Number(Boolean(branchFilter)) + Number(Boolean(locationFilter)) + Number(Boolean(statusFilter)) + Number(Boolean(nameFilter)) + Number(Boolean(emailFilter)) + Number(Boolean(phoneFilter)) + Number(Boolean(fromDate)) + Number(Boolean(toDate));

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-navy">Employees</h2>
      {isOwner && <section className="rounded-2xl border border-amber/30 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3"><h3 className="font-bold text-navy">Application roles &amp; statuses</h3><p className="mt-1 text-xs text-muted">Create reusable status options, then save named status sets and assign them to employees below.</p></div>
        <div className="grid gap-4 lg:grid-cols-2">
          <form onSubmit={saveCustomStatus} className="flex flex-wrap items-end gap-2 rounded-xl bg-offwhite p-3"><label className="min-w-48 flex-1 text-xs font-semibold text-navy">New application status<input required minLength={2} maxLength={80} value={newStatusLabel} onChange={(event) => setNewStatusLabel(event.target.value)} placeholder="e.g. Re-submitted to Government Portal" className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-sm" /></label><button disabled={savingStatusConfig} className="rounded-lg bg-amber px-4 py-2 text-sm font-bold text-navy disabled:opacity-50">Add status</button></form>
          <form onSubmit={saveStatusRole} className="grid gap-2 rounded-xl bg-offwhite p-3 sm:grid-cols-[1fr_1.2fr_auto] sm:items-end"><label className="text-xs font-semibold text-navy">Role / status set name<input required minLength={2} maxLength={60} value={newStatusRoleName} onChange={(event) => setNewStatusRoleName(event.target.value)} placeholder="e.g. Bank follow-up" className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-sm" /></label><label className="text-xs font-semibold text-navy">Statuses<select multiple size={3} value={newStatusRoleValues} onChange={(event) => setNewStatusRoleValues([...event.target.selectedOptions].map((option) => option.value))} className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-sm">{[...EMPLOYEE_APPLICATION_STATUS_OPTIONS, ...customStatuses].map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label><button disabled={savingStatusConfig || !newStatusRoleValues.length} className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Save role</button></form>
        </div>
        {customStatuses.length > 0 && <p className="mt-3 text-xs text-muted">Custom statuses: {customStatuses.map((status) => status.label).join(" · ")}</p>}
        {statusRoles.length > 0 && <p className="mt-1 text-xs text-muted">Saved roles: {statusRoles.map((role) => role.name).join(" · ")}</p>}
        {statusConfigError && <p className="mt-2 text-xs font-semibold text-red-600">{statusConfigError}</p>}
      </section>}
      <div className="flex w-full flex-wrap gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); load(e.currentTarget.value); } }}
              placeholder="Search employees…"
              className="w-full rounded-lg border border-navy/15 py-2.5 pl-9 pr-3.5 text-sm focus:border-amber focus:outline-none"
            />
          </div>
          <button onClick={() => load(search)} disabled={loading} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">Search</button>
          <button onClick={() => setShowFilters((open) => !open)} className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold ${showFilters || activeFilterCount ? "border-amber bg-amber-soft text-navy" : "border-navy/15 bg-white text-navy hover:border-amber"}`}>
            <Filter size={14} /> Filters{activeFilterCount > 0 && <span className="rounded-full bg-amber px-2 text-xs">{activeFilterCount}</span>}
          </button>
          <button onClick={load} disabled={loading} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60">Refresh</button>
          {canEditEmployees && <button
            onClick={() => {
              setEditing(null);
              setShowModal(true);
            }}
            className="flex items-center gap-1.5 rounded-full bg-amber px-4 py-2 text-sm font-bold text-navy hover:bg-amber-hover"
          >
            <Plus size={14} /> Add Employee
          </button>}
      </div>

      {showFilters && <div className="grid gap-3 rounded-2xl border border-navy/10 bg-white p-4 sm:grid-cols-2">
        <FilterInput label="Name" value={nameFilter} onChange={setNameFilter} />
        <FilterInput label="Email" value={emailFilter} onChange={setEmailFilter} />
        <FilterInput label="Phone Number" value={phoneFilter} onChange={setPhoneFilter} />
        <FilterSelect label="Branch" value={branchFilter} onChange={setBranchFilter} options={branches.map((branch) => ({ value: String(branch.id), label: `${branch.name} (${branch.code})` }))} placeholder="All branches" />
        <FilterSelect label="Location" value={locationFilter} onChange={setLocationFilter} options={[...new Set(users.map((employee) => employee.city || employee.state).filter(Boolean))].sort().map((value) => ({ value, label: value }))} placeholder="All locations" />
        <FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={[{ value: "active", label: "Active" }, { value: "suspended", label: "Suspended" }]} placeholder="All statuses" />
        <FilterInput label="From Date" type="date" value={fromDate} onChange={setFromDate} />
        <FilterInput label="To Date" type="date" value={toDate} onChange={setToDate} />
        <FilterSelect label="Sort By" value={sortBy} onChange={setSortBy} options={[{ value: "created_at", label: "Date Created" }, { value: "name", label: "Name" }, { value: "last_login_at", label: "Last Login" }]} placeholder="Sort by" />
        <FilterSelect label="Sort Order" value={sortOrder} onChange={setSortOrder} options={[{ value: "desc", label: "Newest / Z→A" }, { value: "asc", label: "Oldest / A→Z" }]} placeholder="Order" />
        <button onClick={() => { setNameFilter(""); setEmailFilter(""); setPhoneFilter(""); setBranchFilter(""); setLocationFilter(""); setStatusFilter(""); setFromDate(""); setToDate(""); setSortBy("created_at"); setSortOrder("desc"); }} className="justify-self-start text-xs font-semibold text-amber">Reset filters</button>
      </div>}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-amber" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <p className="rounded-xl border border-navy/10 bg-white p-6 text-center text-sm text-muted">
          No employees found.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-navy/10 bg-white">
          <table className="w-full min-w-[1100px] text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-left text-xs font-semibold text-muted">
                <th className="p-3 whitespace-nowrap">Employee ID</th>
                <th className="p-3 whitespace-nowrap">Name</th>
                <th className="p-3 whitespace-nowrap">Email</th>
                <th className="p-3 whitespace-nowrap">Designation</th>
                <th className="p-3 whitespace-nowrap">Department</th>
                <th className="p-3 whitespace-nowrap">Branch</th>
                <th className="p-3 whitespace-nowrap">Dashboard Access</th>
                <th className="p-3 whitespace-nowrap">Status</th>
                <th className="p-3 whitespace-nowrap">Last Login</th>
                <th className="p-3 whitespace-nowrap">Last Logout</th>
                {canEditEmployees && <th className="p-3 whitespace-nowrap">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id} className="border-b border-navy/5">
                  <td className="p-3 font-mono text-xs whitespace-nowrap">{u.user_id}</td>
                  <td className="p-3 font-semibold text-navy whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-soft text-xs font-bold text-navy">
                        {u.profilePhoto ? (
                          <img src={u.profilePhoto} alt={`${u.name} profile`} className="h-full w-full object-cover" />
                        ) : (
                          u.name?.charAt(0)?.toUpperCase() || "E"
                        )}
                      </div>
                      <span>{u.name}</span>
                    </div>
                  </td>
                  <td className="p-3 text-xs whitespace-nowrap">{u.email}</td>
                  <td className="p-3 text-xs whitespace-nowrap">{u.designation || "-"}</td>
                  <td className="p-3 text-xs whitespace-nowrap">{u.department || "-"}</td>
                  <td className="p-3 text-xs whitespace-nowrap">
                    {u.branch_name} ({u.branch_code})
                  </td>
                  <td className="p-3 text-xs">
                    {(u.permissions || []).length
                      ? u.permissions.map((permission) => ({ applications: "Applications", installations: "Installation", employees: "Employees", partners: "Partners", branches: "Branches", submissions: "Submissions" }[permission] || permission)).join(", ")
                      : "No dashboard access"}
                    {u.actionPermissions && <div className="mt-1 text-[11px] leading-4 text-muted">{["applications", "installations", "partners"].filter((module) => u.permissions?.includes(module)).map((module) => {
                      const actionList = module === "partners" ? ["export"] : module === "applications" ? ["view", "edit", "download", "quotation", "export"] : ["view", "edit", "download", "export"];
                      const granted = actionList.filter((action) => u.actionPermissions?.[module]?.[action]).map((action) => action === "export" ? "Excel export" : action === "quotation" ? "Quotation access" : action[0].toUpperCase() + action.slice(1));
                      return `${module === "applications" ? "Applications" : module === "installations" ? "Installation" : "Partners"}: ${granted.join(" / ") || "No actions"}`;
                    }).join(" · ")}</div>}
                    {u.locationPermissions?.branchIds?.length > 0 && <div className="mt-1 text-[11px] leading-4 text-muted">Application branches: {u.locationPermissions.branchIds.map((id) => branches.find((branch) => Number(branch.id) === Number(id))?.name || `#${id}`).join(", ")}</div>}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        u.status === "active"
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="p-3 text-xs text-muted whitespace-nowrap">
                    {u.last_login_at
                      ? new Date(u.last_login_at).toLocaleString("en-IN")
                      : "Never"}
                  </td>
                  <td className="p-3 text-xs text-muted whitespace-nowrap">
                    {u.last_logout_at
                      ? new Date(u.last_logout_at).toLocaleString("en-IN")
                      : "Never"}
                  </td>
                  {canEditEmployees && <td className="p-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button onClick={() => setIdCardEmployee(u)} className="rounded bg-amber-soft px-2 py-1 text-xs font-semibold text-navy hover:bg-amber/30" title="View employee ID card">ID Card</button>
                      <button onClick={() => setCertificateEmployee(u)} className="rounded bg-navy px-2 py-1 text-xs font-semibold text-white hover:bg-navy/85" title="Generate employee certificate">Certificate</button>
                      <button
                        onClick={() => {
                          setEditing(u);
                          setShowModal(true);
                        }}
                        className="rounded bg-navy/10 px-2 py-1 text-xs font-semibold text-navy hover:bg-navy/20"
                      >
                        Edit
                      </button>
                      {canManageEmployeeAccounts && <>
                      <button
                        onClick={() => setTrackingEmployee(u)}
                        className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                        title="View attendance, punch locations and photos"
                      >
                        <MapPin size={12} /> Track
                      </button>
                      <button
                        onClick={() => handleResetPassword(u)}
                        className="rounded bg-amber-soft px-2 py-1 text-xs font-semibold text-navy hover:bg-amber/30"
                        title="Reset Password"
                      >
                        <KeyRound size={12} />
                      </button>
                      <button
                        onClick={() => setSalaryEmployee(u)}
                        className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        title="Generate Salary Slip"
                      >
                        <Banknote size={12} /> Salary
                      </button>
                      <button
                        onClick={() => handleToggleStatus(u)}
                        className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold hover:bg-slate-200"
                        title={u.status === "active" ? "Suspend" : "Activate"}
                      >
                        {u.status === "active" ? (
                          <UserX size={12} />
                        ) : (
                          <UserCheck size={12} />
                        )}
                      </button>
                      {u.status !== "rejected" && <button
                        onClick={() => handleRejectEmployee(u)}
                        className="rounded bg-red-50 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                        title="Reject employee account"
                      >Reject</button>}
                      </>}
                      {(isOwner || isTejashHrEmployee(user)) && <OwnerTrashButton type="employees" id={u.id} />}
                    </div>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <EmployeeModal
          employee={editing}
          branches={branches}
          customStatuses={customStatuses}
          statusRoles={statusRoles}
          onClose={() => {
            setShowModal(false);
            setEditing(null);
          }}
          onSaved={(creds) => {
            load();
            if (creds) setCredentials(creds);
          }}
        />
      )}

      {credentials && (
        <CredentialsModal
          creds={credentials}
          onClose={() => setCredentials(null)}
        />
      )}
      {salaryEmployee && <SalarySlipModal key={salaryEmployee.id} employee={{ ...salaryEmployee, month: salaryEmployee.pay_month || new Date().getMonth() + 1, year: salaryEmployee.pay_year || new Date().getFullYear() }} onClose={() => setSalaryEmployee(null)} onGenerate={generateEmployeeSalarySlip} />}
      {trackingEmployee && <EmployeeAttendanceModal employee={trackingEmployee} onClose={() => setTrackingEmployee(null)} />}
      {idCardEmployee && <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-navy/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setIdCardEmployee(null); }}><div className="my-auto w-full max-w-5xl rounded-2xl bg-white p-4 shadow-2xl sm:p-6"><div className="mb-3 flex justify-end"><button type="button" onClick={() => setIdCardEmployee(null)} className="rounded-full border border-navy/15 px-3 py-1.5 text-sm font-bold text-navy">Close</button></div><ProfileIdentityCard person={{ name: idCardEmployee.name, id: idCardEmployee.user_id, phone: idCardEmployee.phone, designation: idCardEmployee.designation, department: idCardEmployee.department, branch: idCardEmployee.branch_name, bloodGroup: idCardEmployee.blood_group || idCardEmployee.bloodGroup, photo: idCardEmployee.profilePhoto, kind: "Employee" }} /></div></div>}
      {certificateEmployee && <EmployeeCertificate employee={certificateEmployee} onClose={() => setCertificateEmployee(null)} />}
    </div>
  );
}

function EmployeeAttendanceModal({ employee, onClose }) {
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const toInputDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const [from, setFrom] = useState(toInputDate(monthStart));
  const [to, setTo] = useState(toInputDate(today));
  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getAttendanceRegister({ from, to, search: employee.user_id || employee.name });
      const data = response.data || {};
      setItems((data.items || []).filter((item) => Number(item.employee_id) === Number(employee.id)));
      setEvents((data.events || []).filter((item) => Number(item.employee_id) === Number(employee.id)));
    } catch (err) {
      setError(err.message || "Could not load employee attendance.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);
  const mapHref = (lat, lng) => `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
  const hasCoordinates = (lat, lng) => lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
  const clockLabel = (value) => value ? attendanceDateTimeLabel(value) : "—";
  const eventNames = { clock_in: "Clock in", clock_out: "Clock out", break_start: "Break started", break_end: "Break ended", custom: "Manual update" };
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 sm:p-5" onClick={onClose}>
    <section onClick={(event) => event.stopPropagation()} className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
      <header className="flex items-start justify-between gap-4 border-b border-navy/10 p-5"><div><h2 className="text-lg font-bold text-navy">Employee attendance &amp; tracking</h2><p className="mt-1 text-sm text-muted">{employee.name} · {employee.user_id} · {employee.branch_name || "No branch"}</p><p className="mt-1 text-xs text-muted">Shows attendance punch history. Map points are captured only when the employee opts in to location sharing.</p></div><button type="button" onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-slate-100" aria-label="Close"><X size={20} /></button></header>
      <div className="flex flex-wrap items-end gap-3 border-b border-navy/10 p-4"><label className="text-xs font-semibold text-navy/70">From<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-lg border border-navy/15 px-3 py-2 text-sm" /></label><label className="text-xs font-semibold text-navy/70">To<input type="date" value={to} min={from} max={toInputDate(today)} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-lg border border-navy/15 px-3 py-2 text-sm" /></label><button type="button" onClick={load} disabled={loading || !from || !to} className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Refresh</button></div>
      <div className="space-y-4 overflow-y-auto p-4 sm:p-5">{error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{loading ? <div className="flex justify-center py-10"><Loader2 className="animate-spin text-amber" /></div> : <>
        <div className="rounded-xl border border-navy/10"><div className="border-b border-navy/10 px-4 py-3 font-bold text-navy">Punch records</div>{items.length ? <div className="divide-y divide-navy/5">{items.map((item) => <article key={item.id} className="space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-navy">{item.attendance_date}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.clock_out_at ? "bg-green-50 text-green-700" : item.on_break ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"}`}>{item.clock_out_at ? "Logged out" : item.on_break ? "On break" : "Logged in"}</span></div><div className="grid gap-3 text-sm sm:grid-cols-2"><p><span className="text-muted">Clock in:</span> <b>{clockLabel(item.clock_in_at)}</b></p><p><span className="text-muted">Clock out:</span> <b>{clockLabel(item.clock_out_at)}</b></p><p><span className="text-muted">Net work:</span> <b>{Math.floor(Number(item.worked_minutes || 0) / 60)}h {Number(item.worked_minutes || 0) % 60}m</b></p><p><span className="text-muted">Break:</span> <b>{Math.floor(Number(item.break_minutes || 0) / 60)}h {Number(item.break_minutes || 0) % 60}m</b></p></div><div className="flex flex-wrap gap-2">{[["Clock-in", item.clock_in_latitude, item.clock_in_longitude, item.clock_in_accuracy_m, item.id, "clock-in"], ["Clock-out", item.clock_out_latitude, item.clock_out_longitude, item.clock_out_accuracy_m, item.id, "clock-out"]].map(([label, lat, lng, accuracy, id, action]) => hasCoordinates(lat, lng) && <a key={`${action}-${id}`} href={mapHref(lat, lng)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"><MapPin size={13} />{label} map{accuracy != null ? ` · ±${Math.round(Number(accuracy))}m` : ""}</a>)}{item.clock_in_photo_key && <a href={attendancePhotoHref(item.id, "clock-in")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-amber-soft px-3 py-2 text-xs font-semibold text-navy hover:bg-amber/30"><Camera size={13} />Clock-in photo</a>}{item.clock_out_photo_key && <a href={attendancePhotoHref(item.id, "clock-out")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-amber-soft px-3 py-2 text-xs font-semibold text-navy hover:bg-amber/30"><Camera size={13} />Clock-out photo</a>}{!hasCoordinates(item.clock_in_latitude, item.clock_in_longitude) && !hasCoordinates(item.clock_out_latitude, item.clock_out_longitude) && <span className="text-xs text-muted">No GPS location shared for these punches.</span>}</div>{item.breaks?.length > 0 && <div className="text-xs text-muted">Breaks: {item.breaks.map((entry, index) => <span key={entry.id}>{index > 0 ? " · " : ""}{entry.break_type}: {clockLabel(entry.break_start_at)} – {clockLabel(entry.break_end_at)}</span>)}</div>}</article>)}</div> : <p className="p-4 text-sm text-muted">No attendance punches found in this date range.</p>}</div>
        <div className="rounded-xl border border-navy/10"><div className="border-b border-navy/10 px-4 py-3 font-bold text-navy">Attendance events</div>{events.length ? <div className="divide-y divide-navy/5">{events.map((event) => <div key={event.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm"><span className="font-semibold text-navy">{event.event_label || eventNames[event.event_type] || event.event_type}{event.note ? <span className="block text-xs font-normal text-muted">{event.note}</span> : null}</span><span className="text-xs text-muted">{clockLabel(event.event_at)}{event.entered_by_name ? ` · updated by ${event.entered_by_name}` : ""}</span></div>)}</div> : <p className="p-4 text-sm text-muted">No manually recorded attendance events in this date range.</p>}</div>
      </>}</div>
      <footer className="border-t border-navy/10 p-4 text-right"><button type="button" onClick={onClose} className="rounded-lg border border-navy/15 px-4 py-2 text-sm font-semibold text-navy">Close</button></footer>
    </section>
  </div>;
}

function SalarySlipModal({ employee, onClose, onGenerate, onPublished }) {
  const now = new Date();
  const savedNumber = (key) => employee[key] == null ? "0" : String(Number(employee[key]));
  const savedGrossSalary = Number(employee.gross_salary || employee.joining_gross_salary || 0);
  const defaultGrossSalary = savedGrossSalary > 0 ? savedGrossSalary : 10000;
  const defaultBasicSalary = Math.round(defaultGrossSalary * 0.5 * 100) / 100;
  const defaultHra = Math.round(defaultGrossSalary * 0.4 * 100) / 100;
  const defaultAllowance = Math.round((defaultGrossSalary - defaultBasicSalary - defaultHra) * 100) / 100;
  const [form, setForm] = useState(() => ({
    month: String(employee.month || now.getMonth() + 1), year: String(employee.year || now.getFullYear()), grossSalary: String(defaultGrossSalary),
    incentive: "0", bonus: "0", employerEpf: savedNumber("employer_epf"), employerEsi: savedNumber("employer_esi"), termLifeInsurance: savedNumber("term_life_insurance"),
    healthInsurance: savedNumber("health_insurance"), employeeEpf: savedNumber("employee_epf"), employeeEsi: savedNumber("employee_esi"), professionalTax: savedNumber("professional_tax"), advanceSalary: "0", scheduledAdvanceRecovery: String(Number(employee.monthly_advance_installment || 0)),
  }));
  const autoForm = useRef(null);
  if (!autoForm.current) autoForm.current = { ...form };
  const initialSalaryStructure = employee.salary_structure || "standard";
  const [salaryStructure, setSalaryStructure] = useState(employee.salary_structure || "standard");
  const [entryMode, setEntryMode] = useState("auto");
  const [customStructure, setCustomStructure] = useState({
    basicSalary: savedGrossSalary > 0 ? savedNumber("basic_salary") : String(defaultBasicSalary),
    hra: savedGrossSalary > 0 ? savedNumber("hra") : String(defaultHra),
    allowance: savedGrossSalary > 0 ? savedNumber("allowance") : String(defaultAllowance),
  });
  const autoCustomStructure = useRef(null);
  if (!autoCustomStructure.current) autoCustomStructure.current = { ...customStructure };
  const [saving, setSaving] = useState(false);
  const [draftSlip, setDraftSlip] = useState(null);
 const [joiningDate, setJoiningDate] = useState(() => String(employee.joining_date || "").trim());
  const [hasDownloadedDraft, setHasDownloadedDraft] = useState(false);
  const [error, setError] = useState("");
  const [attendancePreview, setAttendancePreview] = useState(null);
  const autoAttendancePreview = useRef(null);
  const autoGrossSalary = useRef(defaultGrossSalary);
  const autoAttendanceCalculationMode = useRef("hours");
  const [attendanceCalculationMode, setAttendanceCalculationMode] = useState("hours");
  const [attendancePreviewError, setAttendancePreviewError] = useState("");
 const [attendanceDeductionCustomized, setAttendanceDeductionCustomized] = useState(false); const [rateOverride, setRateOverride] = useState(""); const [hoursSalaryOverride, setHoursSalaryOverride] = useState(""); const [netOverride, setNetOverride] = useState(""); const [unpaidHoursOverride, setUnpaidHoursOverride] = useState("");
  const gross = Number(form.grossSalary || 0);
  const basic = salaryStructure === "custom" ? Number(customStructure.basicSalary || 0) : Math.round(gross * 50) / 100;
  const hra = salaryStructure === "custom" ? Number(customStructure.hra || 0) : Math.round(gross * 40) / 100;
  const allowance = salaryStructure === "custom" ? Number(customStructure.allowance || 0) : Math.round((gross - basic - hra) * 100) / 100;
  const calculatedGross = salaryStructure === "custom" ? Math.round((basic + hra + allowance + Number.EPSILON) * 100) / 100 : gross;
  const incentive = Number(form.incentive || 0);
  const bonus = Number(form.bonus || 0);
  const scheduledAdvanceRecovery = Number(form.scheduledAdvanceRecovery || 0);
  const standardHoursValue = Number(attendancePreview?.standardHours || 0);
  const workedHoursValue = Number(attendancePreview?.workedHours || 0);
 const hourlyRateAuto = standardHoursValue > 0 ? Math.ceil(calculatedGross / standardHoursValue / 0.25 - 1e-9) * 0.25 : 0;
 const hourlyRate = rateOverride !== "" ? Number(rateOverride) : hourlyRateAuto; const bonusDayCount = Number(attendancePreview?.paidSundayCount || 0); const payableHours = Math.max(0, workedHoursValue); const hoursSalaryAuto = standardHoursValue > 0 ? Math.floor(hourlyRate * payableHours * 100 + 1e-9) / 100 : calculatedGross;
  const hoursSalary = hoursSalaryOverride !== "" ? Number(hoursSalaryOverride) : hoursSalaryAuto; const unpaidHoursAuto = Math.max(0, standardHoursValue - payableHours); const unpaidHoursValue = unpaidHoursOverride !== "" ? Number(unpaidHoursOverride) : unpaidHoursAuto;
   const daysPresentValue = Number(attendancePreview?.workedDays || 0) + bonusDayCount;
  const standardDaysValue = Number(attendancePreview?.standardDays || 30);
  const bonusDailySalary = standardDaysValue > 0 ? calculatedGross / standardDaysValue : 0;
  const attendanceBonusSalary = Math.round((bonusDailySalary * bonusDayCount + Number.EPSILON) * 100) / 100;
  const attendanceDeductionDefault = attendanceCalculationMode === "days"
    ? Math.max(0, Math.round((calculatedGross - Math.floor((calculatedGross / standardDaysValue) * Math.min(daysPresentValue, standardDaysValue) + 1e-9)) * 100) / 100)
    : Math.max(0, Math.round((calculatedGross - hoursSalary + Number.EPSILON) * 100) / 100);
  const attendanceDeduction = attendanceDeductionCustomized
    ? Number(form.attendanceDeduction || 0)
    : attendanceDeductionDefault;
  const deductions = Number(form.employeeEpf || 0) + Number(form.employeeEsi || 0) + Number(form.professionalTax || 0) + Number(form.advanceSalary || 0) + scheduledAdvanceRecovery + attendanceDeduction;
  const totalEarnings = Math.max(calculatedGross, hoursSalary) + incentive + bonus + attendanceBonusSalary;
    const netSalaryAuto = Math.max(0, totalEarnings - deductions); const netSalary = netOverride !== "" ? Number(netOverride) : netSalaryAuto; const attendanceDeductionFinal = attendanceDeduction;
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const returnToAutoCalculation = () => {
    setEntryMode("auto");
    setForm((current) => ({ ...autoForm.current, month: current.month, year: current.year, grossSalary: String(autoGrossSalary.current || defaultGrossSalary) }));
    setSalaryStructure(initialSalaryStructure);
    setCustomStructure({ ...autoCustomStructure.current });
    setAttendancePreview(autoAttendancePreview.current ? { ...autoAttendancePreview.current } : autoAttendancePreview.current);
    setAttendanceCalculationMode(autoAttendanceCalculationMode.current);
    setRateOverride("");
    setHoursSalaryOverride("");
    setUnpaidHoursOverride("");
    setAttendanceDeductionCustomized(false);
    setNetOverride("");
  };
  const updatePeriod = (key, value) => { setEntryMode("auto"); setRateOverride(""); setHoursSalaryOverride(""); setNetOverride(""); setUnpaidHoursOverride("");
    setAttendanceDeductionCustomized(false);
    update(key, value);
  };
  useEffect(() => {
    let current = true;
    setAttendancePreview(null);
    setAttendancePreviewError("");
    getSalaryAttendancePreview(employee.id, { month: form.month, year: form.year })
      .then((response) => {
        if (!current) return;
        const preview = response.data || null;
        autoAttendancePreview.current = preview ? { ...preview } : null;
        if (Number(preview?.grossSalary) > 0) autoGrossSalary.current = Number(preview.grossSalary);
        setAttendancePreview(preview);
        const previewMode = response.data?.calculationMode || "hours";
        autoAttendanceCalculationMode.current = previewMode;
        setAttendanceCalculationMode(previewMode);
        setForm((existing) => Number(existing.grossSalary || 0) > 0
          ? existing
          : { ...existing, grossSalary: response.data?.grossSalary ? String(response.data.grossSalary) : "" });
        if (Number(preview?.grossSalary) > 0 && !Number(autoForm.current.grossSalary || 0)) {
          autoForm.current = { ...autoForm.current, grossSalary: String(preview.grossSalary) };
        }
      })
      .catch((err) => { if (current) setAttendancePreviewError(err.message || "Attendance calculation could not be loaded."); });
    return () => { current = false; };
  }, [employee.id, form.month, form.year]);
  useEffect(() => {
    let current = true;
    getEmployeeSalaryAdvances(employee.id).then((response) => {
      if (!current) return;
      const payPeriod = Number(form.year) * 100 + Number(form.month);
      const recovery = (response.data?.items || []).reduce((sum, advance) => {
        const startsByThisPeriod = Number(advance.first_recovery_year) * 100 + Number(advance.first_recovery_month) <= payPeriod;
        if (advance.status !== "active" || !startsByThisPeriod) return sum;
        const outstanding = Math.max(0, Number(advance.total_amount) - Number(advance.recovered_amount));
        return sum + Math.min(Number(advance.monthly_installment), outstanding);
      }, 0);
      setForm((existing) => ({ ...existing, scheduledAdvanceRecovery: recovery.toFixed(2) }));
      autoForm.current = { ...autoForm.current, scheduledAdvanceRecovery: recovery.toFixed(2) };
    }).catch((err) => { if (current) setError(err.message || "Could not load the scheduled advance recovery."); });
    return () => { current = false; };
  }, [employee.id, form.month, form.year]);
  const draftPayload = () => ({
   joiningDate: joiningDate.trim(), employeeId: employee.id, month: Number(form.month), year: Number(form.year), grossSalary: calculatedGross, salaryStructure, attendanceCalculationMode,
    basicSalary: basic, hra, allowance, incentive, bonus,
    employerEpf: Number(form.employerEpf), employerEsi: Number(form.employerEsi),
    termLifeInsurance: Number(form.termLifeInsurance), healthInsurance: Number(form.healthInsurance),
    employeeEpf: Number(form.employeeEpf), employeeEsi: Number(form.employeeEsi),
    professionalTax: Number(form.professionalTax), advanceSalary: Number(form.advanceSalary), scheduledAdvanceRecovery, scheduledAdvanceRecoveryManual: isCustomCalculation, attendanceDeduction: attendanceDeductionFinal, attendanceDeductionManual: rateOverride !== "" || hoursSalaryOverride !== "" || attendanceDeductionCustomized,
    manualNetSalary: netOverride === "" ? null : netSalary,
    attendanceStandardHours: attendancePreview?.standardHours || 0,
    attendanceWorkedHours: attendancePreview?.workedHours || 0,
    attendancePayableHours: payableHours,
       attendanceUnpaidHours: attendanceCalculationMode === "hours" ? unpaidHoursValue : (attendancePreview?.unpaidHours || 0),
    attendancePaidSundays: attendancePreview?.paidSundayCount || 0,
    attendanceStandardDays: attendancePreview?.standardDays || 0,
    attendanceWorkedDays: attendancePreview?.workedDays || 0,
    attendanceUnpaidDays: attendancePreview?.unpaidDays || 0,
  });
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await onGenerate(draftPayload());
      setDraftSlip(response.data);
      setHasDownloadedDraft(false);
    } catch (err) {
      setError(err.message || "Could not generate salary slip.");
    } finally {
      setSaving(false);
    }
  };
  const downloadDraft = async () => {
    if (!draftSlip?.id) return;
    setSaving(true);
    setError("");
    try {
      const response = await onGenerate(draftPayload());
      setDraftSlip(response.data);
      await downloadSalarySlip(response.data.id, employee.name, Number(form.month), Number(form.year));
      setHasDownloadedDraft(true);
    } catch (err) {
      setError(err.message || "Could not download the salary slip preview.");
    } finally {
      setSaving(false);
    }
  };
  const publishDraft = async () => {
    if (!draftSlip?.id || !hasDownloadedDraft) return;
    setSaving(true);
    setError("");
    try {
      await publishEmployeeSalarySlip(draftSlip.id);
      onPublished?.();
      alert("Salary slip published. The employee can now view and download it.");
      onClose();
    } catch (err) {
      setError(err.message || "Could not publish the salary slip.");
    } finally {
      setSaving(false);
    }
  };
  const inputClass = "w-full rounded-lg border border-navy/15 px-3 py-2.5 text-sm focus:border-amber focus:outline-none";
  const isCustomCalculation = entryMode === "custom";
  const amountInput = (key, label) => <label key={key} className="text-xs font-semibold text-navy/70">{label} (Rs.)<input type="number" min="0" step="0.01" disabled={!isCustomCalculation} value={form[key]} onChange={(event) => update(key, event.target.value)} className={`${inputClass} mt-1 disabled:bg-slate-100`} /></label>;
  const salaryComponentInput = (key, label, standardValue) => <label key={key} className="text-xs font-semibold text-navy/70">{label} (Rs.)<input type="number" min="0" step="0.01" disabled={!isCustomCalculation} value={salaryStructure === "standard" ? standardValue.toFixed(2) : customStructure[key]} onChange={(event) => { const value = event.target.value; if (salaryStructure === "standard") { setCustomStructure({ basicSalary: basic.toFixed(2), hra: hra.toFixed(2), allowance: allowance.toFixed(2), [key]: value }); setSalaryStructure("custom"); } else setCustomStructure((current) => ({ ...current, [key]: value })); }} className={`${inputClass} mt-1 disabled:bg-slate-100`} /></label>;
    const attendanceMetricInput = (key, label, step = "0.01") => <label key={key} className="block rounded-lg bg-white px-3 py-2 text-xs text-muted">{label}<input type="number" min="0" step={step} disabled={!isCustomCalculation} value={attendancePreview?.[key] ?? ""} onChange={(event) => setAttendancePreview((current) => { if (!current) return current; return { ...current, [key]: event.target.value === "" ? "" : Number(event.target.value) }; })} className={`${inputClass} mt-1 bg-transparent text-sm font-bold text-navy disabled:bg-slate-100`} /></label>;
  const readOnlyAmount = (label, value) => <div key={label} className="rounded-lg bg-slate-50 px-3 py-2"><p className="text-[11px] text-muted">{label}</p><p className="mt-1 text-sm font-bold text-navy">Rs. {value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>;
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
    <form onSubmit={submit} onClick={(event) => event.stopPropagation()} className="max-h-[92vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
      <div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-bold text-navy">Generate Salary Slip</h2><p className="mt-1 text-sm text-muted">{employee.name} · {employee.user_id}</p></div><button type="button" onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-slate-100" aria-label="Close"><X size={20} /></button></div>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-semibold text-navy/70">Month<select required value={form.month} onChange={(event) => updatePeriod("month", event.target.value)} className={`${inputClass} mt-1`}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Intl.DateTimeFormat("en-IN", { month: "long" }).format(new Date(2025, index, 1))}</option>)}</select></label>
        <label className="text-xs font-semibold text-navy/70">Year<input required type="number" min="2000" max="2100" value={form.year} onChange={(event) => updatePeriod("year", event.target.value)} className={`${inputClass} mt-1`} /></label>
      </div>
      <label className="block text-xs font-semibold text-navy/70">Date of joining (DOJ) · salary slip me dikhega<input type="text" value={joiningDate} onChange={(event) => setJoiningDate(event.target.value)} placeholder="15/09/2026" className={`${inputClass} mt-1 max-w-sm`} /></label>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy/10 bg-slate-50 p-4">
        <div><h3 className="font-bold text-navy">Calculation mode</h3><p className="mt-1 text-xs text-muted">Auto uses attendance and salary formulas. Custom unlocks the fields for owner/HR editing.</p></div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={returnToAutoCalculation} className={`rounded-full px-4 py-2 text-xs font-bold ${!isCustomCalculation ? "bg-navy text-white" : "border border-navy/15 bg-white text-navy"}`}>Auto calculation</button><button type="button" onClick={() => setEntryMode("custom")} className={`rounded-full px-4 py-2 text-xs font-bold ${isCustomCalculation ? "bg-amber text-navy" : "border border-navy/15 bg-white text-navy"}`}>Custom calculation</button></div>
      </section>
      <section className="space-y-3 rounded-xl border border-navy/10 bg-offwhite p-4">
        <div>
          <h3 className="font-bold text-navy">Attendance-based salary calculation</h3>
        </div>
        {attendancePreviewError ? <p className="text-sm text-red-600">{attendancePreviewError}</p> : attendancePreview ? <>
          <label className="block max-w-sm text-xs font-semibold text-navy/70">Attendance pay basis<select value="hours" disabled className={`${inputClass} mt-1 disabled:bg-slate-100`}><option value="hours">Working hours (all employees)</option></select></label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {attendanceCalculationMode === "hours" ? <>
              {attendanceMetricInput("standardHours", "Monthly hours")}
              {attendanceMetricInput("workedHours", "Worked Present hours")}
              
             <label className="block rounded-lg bg-white px-3 py-2 text-xs text-muted">Unpaid hours<input type="number" min="0" step="0.01" disabled={!isCustomCalculation} value={unpaidHoursOverride !== "" ? unpaidHoursOverride : unpaidHoursAuto.toFixed(2)} onChange={(event) => setUnpaidHoursOverride(event.target.value)} className={`${inputClass} mt-1 bg-transparent text-sm font-bold text-navy disabled:bg-slate-100`} /></label>
              {attendanceMetricInput("standardDays", "Calendar days in month", "1")}
              {attendanceMetricInput("workedDays", "Worked days", "0.5")}
              {attendanceMetricInput("paidSundayCount", "Bonus days", "1")}
              {readOnlyAmount(`${bonusDayCount} Sunday bonus day${bonusDayCount === 1 ? "" : "s"} × Rs. ${bonusDailySalary.toFixed(2)}`, attendanceBonusSalary)}
              {attendanceMetricInput("unpaidDays", "Absent days", "0.5")}
              <div className="block rounded-lg bg-white px-3 py-2 text-xs text-muted">Present days (auto)<p className="mt-1 py-2.5 text-sm font-bold text-navy">{Number(attendancePreview?.workedDays || 0)} / {Number(attendancePreview?.standardDays || 0)} days</p></div>
              <label className="block rounded-lg bg-white px-3 py-2 text-xs text-muted">Hourly rate (Rs.)<input type="number" min="0" step="0.01" disabled={!isCustomCalculation} value={rateOverride !== "" ? rateOverride : hourlyRateAuto.toFixed(2)} onChange={(event) => setRateOverride(event.target.value)} className={`${inputClass} mt-1 bg-transparent text-sm font-bold text-navy disabled:bg-slate-100`} /></label>
              <label className="block rounded-lg bg-white px-3 py-2 text-xs text-muted">Salary for worked hours (Rs.)<input type="number" min="0" step="0.01" disabled={!isCustomCalculation} value={hoursSalaryOverride !== "" ? hoursSalaryOverride : hoursSalaryAuto} onChange={(event) => setHoursSalaryOverride(event.target.value)} className={`${inputClass} mt-1 bg-transparent text-sm font-bold text-navy disabled:bg-slate-100`} /></label>
            </> : <>
              {attendanceMetricInput("standardHours", "Monthly hours")}
              {attendanceMetricInput("workedHours", "Worked present hours")}
              {attendanceMetricInput("unpaidHours", "Unpaid hours")}
              {attendanceMetricInput("standardDays", "Calendar days in month", "1")}
              {attendanceMetricInput("workedDays", "Worked days", "0.5")}
              
             {attendanceMetricInput("unpaidDays", "Unpaid days so far", "0.5")}
              {attendanceMetricInput("paidSundayCount", "Bonus days", "1")}
              {readOnlyAmount(`${bonusDayCount} Sunday bonus day${bonusDayCount === 1 ? "" : "s"} × Rs. ${bonusDailySalary.toFixed(2)}`, attendanceBonusSalary)}
              <div className="block rounded-lg bg-white px-3 py-2 text-xs text-muted">Present days (auto)<p className="mt-1 py-2.5 text-sm font-bold text-navy">{Number(attendancePreview?.workedDays || 0)} / {Number(attendancePreview?.standardDays || 0)} days</p></div>
            </>}
          </div>
        </> : <p className="text-sm text-muted">Loading this month’s attendance calculation…</p>}
      </section>
      <section className="space-y-3"><div><h3 className="font-bold text-navy">Gross salary and earnings</h3><p className="mt-1 text-xs text-muted">Use the standard 50% / 40% / 10% split or edit Basic, HRA, and Allowance. Incentive and bonus are added separately.</p></div><label className="block max-w-sm text-xs font-semibold text-navy/70">Salary structure<select disabled={!isCustomCalculation} value={salaryStructure} onChange={(event) => { const next = event.target.value; if (next === "custom" && salaryStructure !== "custom") setCustomStructure({ basicSalary: basic.toFixed(2), hra: hra.toFixed(2), allowance: allowance.toFixed(2) }); if (next === "standard" && salaryStructure === "custom") update("grossSalary", calculatedGross ? calculatedGross.toFixed(2) : ""); setSalaryStructure(next); }} className={`${inputClass} mt-1 disabled:bg-slate-100`}><option value="standard">Default split · 50% / 40% / 10%</option><option value="custom">Custom amounts</option></select></label><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{salaryStructure === "standard" ? <><label className="text-xs font-semibold text-navy/70">Gross salary (Rs.)<input required type="number" min="0.01" step="0.01" disabled={!isCustomCalculation} value={form.grossSalary} onChange={(event) => update("grossSalary", event.target.value)} className={`${inputClass} mt-1 disabled:bg-slate-100`} /></label>{salaryComponentInput("basicSalary", "Basic salary · 50%", basic)}{salaryComponentInput("hra", "HRA · 40%", hra)}{salaryComponentInput("allowance", "Allowance · 10%", allowance)}</> : <>{readOnlyAmount("Gross salary · total", calculatedGross)}{salaryComponentInput("basicSalary", "Basic salary", basic)}{salaryComponentInput("hra", "HRA", hra)}{salaryComponentInput("allowance", "Allowance", allowance)}</>}{amountInput("incentive", "Performance / target incentive")}{amountInput("bonus", "Festival / occasion / annual bonus")}</div></section>
      <section className="space-y-3"><div><h3 className="font-bold text-navy">Company-side contributions</h3></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{amountInput("employerEpf", "Employer EPF")}{amountInput("employerEsi", "Employer ESI")}{amountInput("termLifeInsurance", "Term life insurance")}{amountInput("healthInsurance", "Health insurance")}</div></section>
      <section className="space-y-3"><h3 className="font-bold text-navy">Employee deductions</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{amountInput("employeeEpf", "EPF")}{amountInput("employeeEsi", "ESI")}{amountInput("professionalTax", "Professional tax")}<label className="text-xs font-semibold text-navy/70">Scheduled advance recovery (Rs.)<input type="number" min="0" step="0.01" disabled={!isCustomCalculation} value={form.scheduledAdvanceRecovery} onChange={(event) => update("scheduledAdvanceRecovery", event.target.value)} className={`${inputClass} mt-1 disabled:bg-slate-100`} /></label>{amountInput("advanceSalary", "Other advance recovery")}</div>{Number(employee.advance_outstanding || 0) > 0 && <p className="text-xs text-muted">Outstanding advance balance: Rs. {Number(employee.advance_outstanding).toLocaleString("en-IN", { minimumFractionDigits: 2 })}. The scheduled recovery can be adjusted for this salary slip.</p>}</section>
      <div className="rounded-xl bg-amber-soft p-4"><p className="text-xs font-semibold text-navy/70">Net Salary Payable (Rs.) · Final amount</p><input type="number" min="0" step="0.01" disabled={!isCustomCalculation} value={netOverride !== "" ? netOverride : netSalaryAuto.toFixed(2)} onChange={(event) => setNetOverride(event.target.value)} className={`${inputClass} mt-1 bg-white text-xl font-extrabold text-navy disabled:bg-slate-100`} />{isCustomCalculation && netOverride !== "" && <button type="button" onClick={() => setNetOverride("")} className="mt-2 text-xs font-semibold text-navy underline">Auto calculation par wapas jao</button>}</div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {draftSlip && <p className="rounded-lg bg-amber-soft p-3 text-sm text-navy">Draft saved for review. Download PDF saves the latest form values and downloads the preview. Publish becomes available after the download.</p>}
      <div className="flex flex-wrap justify-end gap-2"><button type="button" onClick={onClose} className="rounded-full border border-navy/15 px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={saving || !attendancePreview || !(salaryStructure === "custom" ? calculatedGross > 0 : gross > 0) || netSalary < 0} className="rounded-full bg-amber px-5 py-2 text-sm font-bold text-navy disabled:opacity-50">{saving ? "Saving..." : draftSlip ? "Save Draft" : "Generate Draft"}</button>{draftSlip && <><button type="button" onClick={downloadDraft} disabled={saving} className="inline-flex items-center gap-2 rounded-full border border-navy/15 px-4 py-2 text-sm font-semibold text-navy disabled:opacity-50"><Download size={15}/>Download PDF</button><button type="button" onClick={publishDraft} disabled={saving || !hasDownloadedDraft} className="rounded-full bg-navy px-5 py-2 text-sm font-bold text-white disabled:opacity-50">Publish</button></>}</div>
    </form>
  </div>;
}
function EmployeeModal({ employee, branches, customStatuses = [], statusRoles = [], onClose, onSaved }) {
  const employeeApplicationStatusOptions = [...EMPLOYEE_APPLICATION_STATUS_OPTIONS, ...customStatuses];
  const isEdit = !!employee;
  const existingModules = employee?.permissions || ["applications"];
  const initialActionPermissions = Object.fromEntries(["applications", "installations"].map((module) => [module, {
    view: employee?.actionPermissions ? Boolean(employee.actionPermissions?.[module]?.view) : existingModules.includes(module),
    edit: employee?.actionPermissions ? Boolean(employee.actionPermissions?.[module]?.edit) : existingModules.includes(module),
    download: employee?.actionPermissions ? Boolean(employee.actionPermissions?.[module]?.download) : existingModules.includes(module),
    export: Boolean(employee?.actionPermissions?.[module]?.export),
    ...(module === "applications" ? { quotation: Boolean(employee?.actionPermissions?.applications?.quotation || employee?.actionPermissions?.applications?.download) } : {}),
    statusUpdates: Array.isArray(employee?.actionPermissions?.[module]?.statusUpdates)
      ? module === "applications"
        ? normalizeApplicationStatusPermissionValues(employee.actionPermissions[module].statusUpdates)
        : employee.actionPermissions[module].statusUpdates
        : (module === "applications" ? employeeApplicationStatusOptions.map((status) => status.value) : INSTALLATION_STATUSES.map((status) => status.value)),
  }]));
  initialActionPermissions.partners = { export: Boolean(employee?.actionPermissions?.partners?.export) };
  const [form, setForm] = useState({
    name: employee?.name || "",
    email: employee?.email || "",
    phone: employee?.phone || "",
    branchId: employee?.branch_id || "",
    designation: employee?.designation || "",
    department: employee?.department || "",
    permissions: Array.isArray(employee?.permissions) ? employee.permissions : ["applications"],
    actionPermissions: initialActionPermissions,
    locationPermissions: employee?.locationPermissions || { applications: [], installations: [], branchIds: [] },
    userId: employee?.user_id || "",
    address: employee?.address || "",
    city: employee?.city || "",
    state: employee?.state || "",
    pincode: employee?.pincode || "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [profilePhoto, setProfilePhoto] = useState(null);

  const toggleModule = (module, checked) => setForm((current) => ({
    ...current,
    permissions: checked ? [...new Set([...current.permissions, module])] : current.permissions.filter((permission) => permission !== module),
    ...(["applications", "installations"].includes(module) ? {
      actionPermissions: { ...current.actionPermissions, [module]: { ...current.actionPermissions[module], view: checked, edit: checked, download: checked, ...(module === "applications" ? { quotation: checked } : {}) } },
    } : module === "partners" && !checked ? { actionPermissions: { ...current.actionPermissions, partners: { export: false } } } : {}),
  }));

  const toggleAction = (module, action, checked) => setForm((current) => {
    const next = { ...current.actionPermissions[module], [action]: checked };
    let permissions = current.permissions;
    if (action === "view" && !checked) {
      Object.assign(next, { edit: false, download: false });
      permissions = permissions.filter((permission) => permission !== module);
    }
    if (module !== "partners" && action !== "view" && checked) next.view = true;
    if (action !== "view" && checked && !permissions.includes(module)) permissions = [...permissions, module];
    if (action === "view" && checked && !permissions.includes(module)) permissions = [...permissions, module];
    return { ...current, permissions, actionPermissions: { ...current.actionPermissions, [module]: next } };
  });

  const toggleStatusUpdate = (module, status, checked) => setForm((current) => {
    const statusUpdates = current.actionPermissions[module]?.statusUpdates || [];
    return {
      ...current,
      actionPermissions: {
        ...current.actionPermissions,
        [module]: {
          ...current.actionPermissions[module],
          statusUpdates: checked ? [...new Set([...statusUpdates, status])] : statusUpdates.filter((value) => value !== status),
        },
      },
    };
  });

  const setModuleStatusUpdates = (module, statuses) => setForm((current) => ({
    ...current,
    actionPermissions: { ...current.actionPermissions, [module]: { ...current.actionPermissions[module], statusUpdates: statuses } },
  }));

  const toggleLocationPermission = (module, location, checked) => setForm((current) => {
    const selected = current.locationPermissions?.[module] || [];
    return {
      ...current,
      locationPermissions: {
        ...current.locationPermissions,
        [module]: checked ? [...new Set([...selected, location])] : selected.filter((item) => item !== location),
      },
    };
  });

  const toggleBranchPermission = (branchId, checked) => setForm((current) => {
    const selected = current.locationPermissions?.branchIds || [];
    const id = Number(branchId);
    return {
      ...current,
      locationPermissions: {
        ...current.locationPermissions,
        branchIds: checked ? [...new Set([...selected.map(Number), id])] : selected.filter((item) => Number(item) !== id),
      },
    };
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      let profilePhotoKey = form.profilePhoto;
      if (profilePhoto) {
        if (!profilePhoto.type.startsWith("image/")) {
          throw new Error("Profile photo must be an image file");
        }
        if (profilePhoto.size > 5 * 1024 * 1024) {
          throw new Error("Profile photo must be 5 MB or smaller");
        }
        const uploaded = await uploadFilesToS3("employee-profiles", {
          profilePhoto,
        });
        profilePhotoKey = uploaded.profilePhoto;
      }
      const payload = { ...form, ...(profilePhotoKey ? { profilePhoto: profilePhotoKey } : {}) };
      if (isEdit) {
        await updateEmployee(employee.id, payload);
        onSaved(null);
      } else {
        const res = await createEmployee(payload);
        onSaved({
          userId: res.data.userId || res.data.user_id,
          email: res.data.email,
          password: res.data.generatedPassword,
        });
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy/60 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mx-auto my-2 flex max-h-[calc(100vh-2rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-navy via-navy to-navy-light px-6 py-5">
          <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-amber/20" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber via-amber/60 to-transparent" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-amber text-navy"><Pencil size={20} /></span><div><h3 className="text-xl font-extrabold text-white">{isEdit ? "Edit Employee" : "Add Employee"}</h3><p className="mt-0.5 text-xs text-white/70">{isEdit ? `${employee.name} · ${employee.user_id || "Employee"}` : "Enter employee details and configure dashboard access."}</p></div></div>
            <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/25 transition hover:bg-white/20"><X size={18} /></button>
          </div>
        </div>

        {error && <div role="alert" className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">{error}</div>}

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto space-y-4 bg-offwhite/60 p-5 sm:p-6">
          <InstallationEditSection icon={Users} title="Employee Details">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
            required
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(v) => setForm({ ...form, email: v })}
            required
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={(v) => setForm({ ...form, phone: v })}
            required
          />
          </div>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-navy/70">
              Profile Photo (optional)
            </span>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-soft text-sm font-bold text-navy">
                {profilePhoto ? (
                  <img src={URL.createObjectURL(profilePhoto)} alt="Selected profile" className="h-full w-full object-cover" />
                ) : employee?.profilePhoto ? (
                  <img src={employee.profilePhoto} alt={`${employee.name} profile`} className="h-full w-full object-cover" />
                ) : (
                  (form.name || "E").charAt(0).toUpperCase()
                )}
              </div>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setProfilePhoto(e.target.files?.[0] || null)}
                className="block w-full text-xs text-muted file:mr-3 file:rounded-full file:border-0 file:bg-amber-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-navy"
              />
            </div>
            <span className="mt-1 block text-[11px] text-muted">PNG, JPG, or WebP; maximum 5 MB.</span>
          </label>
          </InstallationEditSection>

          <InstallationEditSection icon={Building2} title="Role & Access Details">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Designation"
              value={form.designation}
              onChange={(v) => setForm({ ...form, designation: v })}
              placeholder="e.g. Sales Executive"
            />
            <Input
              label="Department"
              value={form.department}
              onChange={(v) => setForm({ ...form, department: v })}
              placeholder="e.g. Sales / Field Ops"
            />
          </div>

          <Input
            label="Employee ID"
            value={form.userId}
            onChange={(v) => setForm({ ...form, userId: v })}
            placeholder={isEdit ? "" : "Leave blank to generate automatically"}
            readOnly={isEdit}
            maxLength={30}
          />
          </InstallationEditSection>

          <fieldset className="rounded-2xl border border-navy/10 bg-white p-5">
            <legend className="px-1 text-sm font-bold text-navy">Dashboard access</legend>
            <p className="mb-3 text-xs text-muted">Choose dashboard sections and grant Excel export separately for Applications, Installations, and Partners.</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[["applications", "Applications"], ["installations", "Installation"], ["employees", "Employees"], ["partners", "Partners"], ["branches", "Branches"], ["submissions", "Submissions"]].map(([value, label]) => (
                <div key={value} className="rounded-lg bg-offwhite p-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-navy">
                    <input type="checkbox" checked={form.permissions.includes(value)} onChange={(event) => toggleModule(value, event.target.checked)} className="accent-amber" />
                    {label}
                  </label>
                  {["applications", "installations"].includes(value) && form.permissions.includes(value) && <div className="mt-2 border-t border-navy/10 pt-2"><p className="mb-1 text-[11px] font-semibold text-muted">Location access</p><div className="flex flex-wrap gap-x-3 gap-y-1">{SERVICE_LOCATIONS.map(({ key, label }) => { const location = key === "kolkata" ? "west_bengal" : key; return <label key={location} className="flex items-center gap-1.5 text-xs text-navy/80"><input type="checkbox" checked={Boolean(form.locationPermissions?.[value]?.includes(location))} onChange={(event) => toggleLocationPermission(value, location, event.target.checked)} className="accent-amber" />{label}</label>; })}</div>{value === "applications" && <div className="mt-2 border-t border-navy/10 pt-2"><p className="mb-1 text-[11px] font-semibold text-muted">Branch access (optional; overrides state access)</p><div className="max-h-32 space-y-1 overflow-y-auto">{branches.map((branch) => <label key={branch.id} className="flex items-center gap-2 text-xs text-navy/80"><input type="checkbox" checked={Boolean(form.locationPermissions?.branchIds?.map(Number).includes(Number(branch.id)))} onChange={(event) => toggleBranchPermission(branch.id, event.target.checked)} className="accent-amber" /><span>{branch.name} ({branch.code})</span><span className="text-muted">{[branch.district, branch.state].filter(Boolean).join(", ")}</span></label>)}</div><p className="mt-1 text-[10px] text-muted">Selected branches restrict this employee to applications from those branches.</p></div>}</div>}
                  {["applications", "installations", "partners"].includes(value) && form.permissions.includes(value) && <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-navy/10 pt-2">{(value === "partners" ? [["export", "Excel export"]] : value === "applications" ? [["view", "View"], ["edit", "Edit"], ["download", "PDF download"], ["quotation", "Quotation access"], ["export", "Excel export"]] : [["view", "View"], ["edit", "Edit"], ["download", "PDF download"], ["export", "Excel export"]]).map(([action, actionLabel]) => <label key={action} className="flex items-center gap-1.5 text-xs text-navy/80"><input type="checkbox" checked={Boolean(form.actionPermissions[value]?.[action])} disabled={value !== "partners" && action !== "view" && !form.actionPermissions[value]?.view} onChange={(event) => toggleAction(value, action, event.target.checked)} className="accent-amber" />{actionLabel}</label>)}</div>}
                  {value === "applications" && form.permissions.includes(value) && <p className="mt-1 text-[10px] text-muted">PDF download includes all customer documents. Quotation access can be granted separately for quotation-only access.</p>}
                  {["applications", "installations"].includes(value) && form.permissions.includes(value) && <details className="mt-2 border-t border-navy/10 pt-2">
                    <summary className="cursor-pointer text-[11px] font-semibold text-navy">Role-wise Status access ({(form.actionPermissions[value]?.statusUpdates || []).filter((status) => status !== "loan_visible").length})</summary>
                    <div className="mt-2 rounded-lg border border-navy/10 bg-white p-2">
                      {!form.actionPermissions[value]?.edit && <p className="mb-2 text-[10px] text-muted">Enable Edit access to configure status permissions.</p>}
                      <div className="mb-2 flex gap-3 text-[11px]">
                        {value === "applications" && statusRoles.length > 0 && <label className="flex items-center gap-1">Saved role<select disabled={!form.actionPermissions[value]?.edit} defaultValue="" onChange={(event) => { const role = statusRoles.find((item) => String(item.id) === event.target.value); if (role) setModuleStatusUpdates(value, role.statuses); }} className="rounded border border-navy/15 bg-white px-2 py-1"><option value="">Choose…</option>{statusRoles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>}
                        <button type="button" disabled={!form.actionPermissions[value]?.edit} onClick={() => setModuleStatusUpdates(value, [
                          ...(value === "applications" ? employeeApplicationStatusOptions : INSTALLATION_STATUSES).map((status) => status.value),
                          ...(value === "applications" ? LOAN_DISBURSED_PERMISSION_STATUSES : []),
                        ])} className="font-semibold text-amber disabled:opacity-50">Select all</button>
                        <button type="button" disabled={!form.actionPermissions[value]?.edit} onClick={() => setModuleStatusUpdates(value, [])} className="font-semibold text-muted disabled:opacity-50">Clear</button>
                      </div>
                      {value === "applications" && <label className="mb-2 flex items-start gap-2 border-b border-navy/10 pb-2 text-[11px] font-semibold text-navy/80">
                        <input
                          type="checkbox"
                          checked={LOAN_DISBURSED_PERMISSION_STATUSES.every((status) => form.actionPermissions[value]?.statusUpdates?.includes(status))}
                          disabled={!form.actionPermissions[value]?.edit}
                          onChange={(event) => setModuleStatusUpdates(value, [...new Set([
                            ...(form.actionPermissions[value]?.statusUpdates || []).filter((status) => !LOAN_DISBURSED_PERMISSION_STATUSES.includes(status)),
                            ...(event.target.checked ? LOAN_DISBURSED_PERMISSION_STATUSES : []),
                          ])])}
                          className="mt-0.5 accent-amber"
                        />
                        <span>Loan Disbursed (Phase 1, Phase 2 &amp; Full Amount)</span>
                      </label>}
                      <div className="max-h-40 space-y-1 overflow-y-auto">
                        {(value === "applications" ? employeeApplicationStatusOptions : INSTALLATION_STATUSES).map((status) => <label key={status.value} className="flex items-start gap-2 text-[11px] text-navy/80">
                          <input type="checkbox" checked={Boolean(form.actionPermissions[value]?.statusUpdates?.includes(status.value))} disabled={!form.actionPermissions[value]?.edit} onChange={(event) => toggleStatusUpdate(value, status.value, event.target.checked)} className="mt-0.5 accent-amber" />
                          <span>{status.label}</span>
                        </label>)}
                      </div>
                    </div>
                  </details>}
                </div>
              ))}
            </div>
          </fieldset>

          <InstallationEditSection icon={MapPin} title="Branch & Address">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-navy/70">
              Branch
            </span>
            <select
              required
              value={form.branchId}
              onChange={(e) => setForm({ ...form, branchId: e.target.value })}
              className="w-full rounded-lg border border-navy/15 bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="">Select branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </label>

          <Input
            label="Address (optional)"
            value={form.address}
            onChange={(v) => setForm({ ...form, address: v })}
          />
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="City"
              value={form.city}
              onChange={(v) => setForm({ ...form, city: v })}
            />
            <Input
              label="State"
              value={form.state}
              onChange={(v) => setForm({ ...form, state: v })}
            />
            <Input
              label="PIN"
              value={form.pincode}
              onChange={(v) => setForm({ ...form, pincode: v })}
            />
          </div>
          </InstallationEditSection>

          {!isEdit && (
            <p className="rounded-lg bg-amber-soft p-3 text-xs text-navy">
              A random password will be generated and shown to you. Share it
              with the employee securely. They will be required to change it
              on first login.
            </p>
          )}

          <div className="sticky bottom-0 -mx-5 -mb-5 flex justify-end gap-3 border-t border-navy/10 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6">
            <button type="button" disabled={loading} onClick={onClose} className="rounded-full border border-navy/20 bg-white px-6 py-2.5 text-sm font-bold text-navy transition hover:border-amber hover:shadow-sm disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-full bg-amber px-6 py-2.5 text-sm font-bold text-navy shadow-sm transition hover:bg-amber-hover hover:shadow-md disabled:opacity-60">{loading && <Loader2 size={16} className="animate-spin" />}{loading ? "Saving..." : isEdit ? "Save All Changes" : "Create Employee"}</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function CredentialsModal({ creds, onClose }) {
  const [copied, setCopied] = useState(false);

  const copyAll = () => {
    const text = [
      `User ID: ${creds.userId || "-"}`,
      `Email: ${creds.email || "-"}`,
      creds.password ? `Password: ${creds.password}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md rounded-2xl bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 size={20} className="text-success" />
          <h3 className="text-lg font-bold text-navy">Credentials</h3>
        </div>
        <p className="mt-2 text-sm text-muted">
          Share these credentials securely with the employee. They will be
          required to change the password on first login.
        </p>
        <div className="mt-4 space-y-3 rounded-lg bg-amber-soft p-4">
          {creds.userId && (
            <div>
              <p className="text-xs font-semibold text-muted">User ID</p>
              <p className="font-mono text-sm font-bold text-navy">
                {creds.userId}
              </p>
            </div>
          )}
          {creds.email && (
            <div>
              <p className="text-xs font-semibold text-muted">Email</p>
              <p className="font-mono text-sm font-bold text-navy">
                {creds.email}
              </p>
            </div>
          )}
          {creds.password && (
            <div>
              <p className="text-xs font-semibold text-muted">Password</p>
              <p className="font-mono text-sm font-bold text-navy">
                {creds.password}
              </p>
            </div>
          )}
        </div>
        <div className="mt-5 flex gap-3">
          <button
            onClick={copyAll}
            className="flex flex-1 items-center justify-center gap-2 rounded-full border border-navy/20 px-5 py-2.5 text-sm font-bold text-navy hover:bg-navy/5"
          >
            <Copy size={14} />
            {copied ? "Copied!" : "Copy"}
          </button>
          <button
            onClick={onClose}
            className="flex-1 rounded-full bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-navy-light"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", required, placeholder, readOnly = false, maxLength }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-navy/70">
        {label}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        readOnly={readOnly}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border border-navy/15 px-3.5 py-2.5 text-sm focus:border-amber focus:outline-none ${readOnly ? "bg-slate-50 text-muted" : ""}`}
      />
    </label>
  );
}

/* ── Branches ─────────────────────────────────────── */

function BranchesTab() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const canDeleteRecords = isOwner || isTejashHrEmployee(user);
  const canManageBranches = isOwner || isTejashHrEmployee(user);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [operationsBranch, setOperationsBranch] = useState(null);
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const openRentAgreement = async (branchId) => {
    const preview = window.open("about:blank", "_blank");
    if (!preview) {
      window.alert("Allow pop-ups to view the rent agreement.");
      return;
    }
    preview.opener = null;
    try {
      const response = await apiFetch(`/branches/${branchId}`);
      const freshUrl = response?.data?.rent_agreement_url;
      if (!freshUrl) throw new Error("Rent agreement is not available for this branch.");
      preview.location.replace(freshUrl);
    } catch (error) {
      preview.close();
      window.alert(error.message || "Could not open the rent agreement. Please try again.");
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await listBranches();
      setBranches(res.data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredBranches = branches.filter((branch) =>
    [branch.name, branch.code, branch.state, branch.district, branch.phone]
      .some((value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase())) &&
    (!statusFilter || branch.status === statusFilter) &&
    (!stateFilter || branch.state === stateFilter)
  );
  const activeFilterCount = Number(Boolean(statusFilter)) + Number(Boolean(stateFilter));

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-navy">Branches</h2>
      <div className="flex w-full flex-wrap gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search branches..." className="w-full rounded-lg border border-navy/15 py-2.5 pl-9 pr-3.5 text-sm focus:border-amber focus:outline-none" />
        </div>
        <button onClick={() => setShowFilters((open) => !open)} className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold ${showFilters || activeFilterCount ? "border-amber bg-amber-soft text-navy" : "border-navy/15 bg-white text-navy hover:border-amber"}`}><Filter size={14} /> Filters{activeFilterCount > 0 && <span className="rounded-full bg-amber px-2 text-xs">{activeFilterCount}</span>}</button>
        <button onClick={load} disabled={loading} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60">Refresh</button>
        {canManageBranches && <button
          onClick={() => {
            setEditing(null);
            setShowModal(true);
          }}
          className="flex items-center gap-1.5 rounded-full bg-amber px-4 py-2 text-sm font-bold text-navy hover:bg-amber-hover"
        >
          <Plus size={14} /> Add Branch
        </button>}
      </div>

      {showFilters && <div className="grid gap-3 rounded-2xl border border-navy/10 bg-white p-4 sm:grid-cols-2">
        <FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} placeholder="All statuses" />
        <FilterSelect label="State" value={stateFilter} onChange={setStateFilter} options={[...new Set(branches.map((branch) => branch.state).filter(Boolean))].sort().map((state) => ({ value: state, label: state }))} placeholder="All states" />
        <button onClick={() => { setStatusFilter(""); setStateFilter(""); }} className="justify-self-start text-xs font-semibold text-amber">Reset filters</button>
      </div>}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-amber" />
        </div>
      ) : filteredBranches.length === 0 ? (
        <p className="rounded-xl border border-navy/10 bg-white p-6 text-center text-sm text-muted">
          {search ? "No matching branches found." : "No branches yet."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBranches.map((b) => (
            <div
              key={b.id}
              className="min-w-0 rounded-2xl border border-navy/10 bg-white p-4 sm:p-5"
            >
              <div className="flex items-start justify-between">
                <div className="min-w-0 pr-2">
                  <p className="text-base font-bold text-navy">{b.name}</p>
                  <p className="text-xs font-mono text-muted">{b.code}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    b.status === "active"
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {b.status}
                </span>
              </div>
              <div className="mt-3 min-w-0 space-y-1 break-words text-xs text-muted">
                <p>
                  {b.district ? `${b.district}, ` : ""}
                  {b.state}
                </p>
                {b.phone && <p>📞 {b.phone}</p>}
                {canManageBranches && (b.office_owner_name || b.office_owner_address || b.office_owner_photo_key || b.office_owner_aadhaar_key || b.office_owner_pan_key || b.bank_name || b.monthly_rent != null || b.rent_valid_from || b.rent_agreement_key) && <div className="mt-3 min-w-0 space-y-1 break-words rounded-lg bg-amber-soft/50 p-3 text-navy">
                  {b.office_owner_photo_url && <img src={b.office_owner_photo_url} alt={`${b.office_owner_name || "Office owner"}`} className="mb-2 h-16 w-16 rounded-full border border-white object-cover" />}
                  {b.office_owner_name && <p>Office owner: {b.office_owner_name}</p>}
                  {b.office_owner_address && <p>Owner address: {b.office_owner_address}</p>}
                  {b.bank_name && <p>Bank: {b.bank_name}</p>}
                  {b.account_number && <p>Account: {b.account_number}</p>}
                  {b.ifsc_code && <p>IFSC: {b.ifsc_code}</p>}
                  {b.rent_duration && <p>Agreement duration: {b.rent_duration}</p>}
                  {b.rent_valid_from && <p>Agreement validity: {String(b.rent_valid_from).slice(0, 10)} to {String(b.rent_valid_until || "").slice(0, 10)}</p>}
                  {b.security_deposit != null && <p>Security deposit: ₹{Number(b.security_deposit).toLocaleString("en-IN")}</p>}
                  {b.monthly_rent != null && <p>Monthly rent: ₹{Number(b.monthly_rent).toLocaleString("en-IN")}</p>}
                  {b.authorized_person && <p>Authorized person: {b.authorized_person}{b.authorized_person_phone ? ` · ${b.authorized_person_phone}` : ""}</p>}
                  {b.rent_agreement_url && <button type="button" onClick={() => openRentAgreement(b.id)} className="mt-1 inline-flex items-center gap-1 font-semibold text-amber">View rent agreement</button>}
                  <div className="flex flex-wrap gap-3 pt-1">{b.office_owner_aadhaar_url && <a href={b.office_owner_aadhaar_url} target="_blank" rel="noreferrer" className="font-semibold text-amber">Owner Aadhaar</a>}{b.office_owner_pan_url && <a href={b.office_owner_pan_url} target="_blank" rel="noreferrer" className="font-semibold text-amber">Owner PAN</a>}</div>
                </div>}
              </div>
              <div className="mt-3 flex gap-3 border-t border-navy/10 pt-3 text-xs">
                <div>
                  <p className="font-semibold text-navy">{b.employee_count}</p>
                  <p className="text-muted">Employees</p>
                </div>
                <div>
                  <p className="font-semibold text-navy">
                    {b.application_count}
                  </p>
                  <p className="text-muted">Applications</p>
                </div>
                <div>
                  <p className="font-semibold text-navy">{b.driver_count || 0}</p>
                  <p className="text-muted">Drivers</p>
                </div>
              </div>
              {canManageBranches && <div className="mt-4 flex gap-2">
                <button
                  onClick={() => {
                    setEditing(b);
                    setShowModal(true);
                  }}
                  className="flex-1 rounded-lg bg-navy/10 px-3 py-2 text-xs font-semibold text-navy hover:bg-navy/20"
                >
                  Edit
                </button>
                {canDeleteRecords && <OwnerTrashButton type="branches" id={b.id} />}
              </div>}
              {canManageBranches && <div className="mt-2 grid grid-cols-3 gap-2">
                {[["electricity", "Electricity"], ["rent", "Rent"], ["fleet", "Drivers & vehicles"]].map(([initialTab, label]) => <button key={initialTab} onClick={() => setOperationsBranch({ branch: b, initialTab })} className="min-w-0 rounded-lg bg-amber-soft px-2 py-2 text-[10px] font-semibold text-navy hover:bg-amber/30 sm:text-xs">{label}</button>)}
              </div>}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <BranchModal
          branch={editing}
          onClose={() => {
            setShowModal(false);
            setEditing(null);
          }}
          onSaved={load}
        />
      )}
      {operationsBranch && <BranchOperationsModal branch={operationsBranch.branch} initialTab={operationsBranch.initialTab} onClose={() => setOperationsBranch(null)} onChanged={load} />}
    </div>
  );
}

function BranchModal({ branch, onClose, onSaved }) {
  const isEdit = !!branch;
  const [form, setForm] = useState({
    name: branch?.name || "",
    code: branch?.code || "",
    state: branch?.state || "",
    district: branch?.district || "",
    address: branch?.address || "",
    phone: branch?.phone || "",
    email: branch?.email || "",
    office_owner_address: branch?.office_owner_address || "",
    office_owner_name: branch?.office_owner_name || "",
    bank_name: branch?.bank_name || "",
    account_number: branch?.account_number || "",
    ifsc_code: branch?.ifsc_code || "",
    rent_duration: branch?.rent_duration || "",
    rent_valid_from: String(branch?.rent_valid_from || "").slice(0, 10),
    rent_valid_until: String(branch?.rent_valid_until || "").slice(0, 10),
    security_deposit: branch?.security_deposit ?? "",
    monthly_rent: branch?.monthly_rent ?? "",
    authorized_person: branch?.authorized_person || "",
    authorized_person_phone: branch?.authorized_person_phone || "",
    rent_agreement_key: branch?.rent_agreement_key || null,
    office_owner_photo_key: branch?.office_owner_photo_key || null,
    office_owner_aadhaar_key: branch?.office_owner_aadhaar_key || null,
    office_owner_pan_key: branch?.office_owner_pan_key || null,
  });
  const [rentAgreementFile, setRentAgreementFile] = useState(null);
  const [ownerPhotoFile, setOwnerPhotoFile] = useState(null);
  const [ownerAadhaarFile, setOwnerAadhaarFile] = useState(null);
  const [ownerPanFile, setOwnerPanFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const uploaded = await uploadFilesToS3("branch-documents", {
        ...(rentAgreementFile ? { rentAgreement: rentAgreementFile } : {}),
        ...(ownerPhotoFile ? { ownerPhoto: ownerPhotoFile } : {}),
        ...(ownerAadhaarFile ? { ownerAadhaar: ownerAadhaarFile } : {}),
        ...(ownerPanFile ? { ownerPan: ownerPanFile } : {}),
      });
      const payload = { ...form,
        ...(uploaded.rentAgreement ? { rent_agreement_key: uploaded.rentAgreement } : {}),
        ...(uploaded.ownerPhoto ? { office_owner_photo_key: uploaded.ownerPhoto } : {}),
        ...(uploaded.ownerAadhaar ? { office_owner_aadhaar_key: uploaded.ownerAadhaar } : {}),
        ...(uploaded.ownerPan ? { office_owner_pan_key: uploaded.ownerPan } : {}),
      };
      if (isEdit) {
        await updateBranch(branch.id, payload);
      } else {
        await createBranch(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy">
            {isEdit ? "Edit Branch" : "Add Branch"}
          </h3>
          <button onClick={onClose} className="text-muted hover:text-navy">
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Input
            label="Branch Name"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
            required
          />
          <Input
            label="Branch Code (e.g. BLS)"
            value={form.code}
            onChange={(v) => setForm({ ...form, code: v.toUpperCase() })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-navy/70">State<input list="branch-state-options" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} required placeholder="Enter or choose a state" className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3.5 py-2.5 text-sm text-navy" /><datalist id="branch-state-options">{SERVICE_LOCATIONS.map(({ label }) => <option key={label} value={label} />)}</datalist></label>
            <Input
              label="District"
              value={form.district}
              onChange={(v) => setForm({ ...form, district: v })}
              required
            />
          </div>
          <h4 className="border-t border-navy/10 pt-4 text-sm font-bold text-navy">Office owner & bank details</h4>
          <Input label="Office owner name" value={form.office_owner_name} onChange={(v) => setForm({ ...form, office_owner_name: v })} />
          <Input label="Office owner address" value={form.office_owner_address} onChange={(v) => setForm({ ...form, office_owner_address: v })} />
          <label className="block text-xs font-semibold text-navy/70">Owner photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setOwnerPhotoFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border border-navy/15 px-3 py-2 text-sm" />{branch?.office_owner_photo_url && <a href={branch.office_owner_photo_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-amber">View current photo</a>}</label>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Bank name" value={form.bank_name} onChange={(v) => setForm({ ...form, bank_name: v })} />
            <Input label="Account number" value={form.account_number} onChange={(v) => setForm({ ...form, account_number: v })} />
            <Input label="IFSC" value={form.ifsc_code} onChange={(v) => setForm({ ...form, ifsc_code: v.toUpperCase() })} maxLength={20} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-navy/70">Owner Aadhaar card<input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(event) => setOwnerAadhaarFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border border-navy/15 px-3 py-2 text-sm" />{branch?.office_owner_aadhaar_url && <a href={branch.office_owner_aadhaar_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-amber">View current Aadhaar</a>}</label>
            <label className="block text-xs font-semibold text-navy/70">Owner PAN card<input type="file" accept=".pdf,image/jpeg,image/png,image/webp" onChange={(event) => setOwnerPanFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border border-navy/15 px-3 py-2 text-sm" />{branch?.office_owner_pan_url && <a href={branch.office_owner_pan_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-amber">View current PAN</a>}</label>
          </div>
          <h4 className="border-t border-navy/10 pt-4 text-sm font-bold text-navy">Rent agreement</h4>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Agreement duration" placeholder="e.g. 11 months" value={form.rent_duration} onChange={(v) => setForm({ ...form, rent_duration: v })} />
            <Input label="Security deposit (₹)" type="number" value={form.security_deposit} onChange={(v) => setForm({ ...form, security_deposit: v })} />
            <Input label="Valid from" type="date" value={form.rent_valid_from} onChange={(v) => setForm({ ...form, rent_valid_from: v })} />
            <Input label="Valid until" type="date" value={form.rent_valid_until} onChange={(v) => setForm({ ...form, rent_valid_until: v })} />
            <Input label="Monthly rent (₹)" type="number" value={form.monthly_rent} onChange={(v) => setForm({ ...form, monthly_rent: v })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Authorized person" value={form.authorized_person} onChange={(v) => setForm({ ...form, authorized_person: v })} />
            <Input label="Authorized person mobile" value={form.authorized_person_phone} onChange={(v) => setForm({ ...form, authorized_person_phone: v })} />
          </div>
          {branch?.rent_agreement_url && <button type="button" onClick={async () => {
            const preview = window.open("about:blank", "_blank");
            if (!preview) { window.alert("Allow pop-ups to view the rent agreement."); return; }
            preview.opener = null;
            try {
              const response = await apiFetch(`/branches/${branch.id}`);
              const freshUrl = response?.data?.rent_agreement_url;
              if (!freshUrl) throw new Error("Rent agreement is not available for this branch.");
              preview.location.replace(freshUrl);
            } catch (error) {
              preview.close();
              window.alert(error.message || "Could not open the rent agreement. Please try again.");
            }
          }} className="inline-flex text-xs font-semibold text-amber">Open current rent agreement</button>}
          <label className="block text-xs font-semibold text-navy/70">Upload rent agreement (PDF, DOC, DOCX or image)<input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp" onChange={(event) => setRentAgreementFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border border-navy/15 px-3 py-2 text-sm" /></label>
          <Input
            label="Address"
            value={form.address}
            onChange={(v) => setForm({ ...form, address: v })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Phone"
              value={form.phone}
              onChange={(v) => setForm({ ...form, phone: v })}
            />
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(v) => setForm({ ...form, email: v })}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-amber px-6 py-3 text-sm font-bold text-navy hover:bg-amber-hover disabled:opacity-60"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : null}
            {isEdit ? "Update" : "Create Branch"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

/* ── Other Submissions ────────────────────────────── */

function BranchOperationsModal({ branch, initialTab = "electricity", onClose, onChanged }) {
  const [tab, setTab] = useState(initialTab);
  const [payments, setPayments] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [proof, setProof] = useState(null);
  const [driverPhoto, setDriverPhoto] = useState(null);
  const [vehiclePhoto, setVehiclePhoto] = useState(null);
  const [payment, setPayment] = useState({ payment_date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), billing_period: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7), amount: "", reference_number: "", note: "" });
  const [vehicle, setVehicle] = useState({ driver_name: "", driver_phone: "", driver_license: "", vehicle_type: "", vehicle_make_model: "", vehicle_registration: "", note: "" });
  const inputClass = "mt-1 w-full min-w-0 rounded-lg border border-navy/15 bg-white px-3 py-2 text-sm text-navy";
  const labelClass = "block min-w-0 text-xs font-semibold text-navy/70";

  const load = async () => {
    setLoading(true); setError("");
    try {
      if (tab === "fleet") { const result = await listBranchFleet(branch.id); setFleet(result.data.items || []); }
      else { const result = await listBranchPayments(branch.id, tab); setPayments(result.data.items || []); }
    } catch (err) { setError(err.message || "Could not load branch history."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [branch.id, tab]);

  const submitPayment = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const uploaded = await uploadFilesToS3("branch-documents", proof ? { paymentProof: proof } : {});
      await addBranchPayment(branch.id, { ...payment, payment_type: tab, ...(uploaded.paymentProof ? { proof_key: uploaded.paymentProof } : {}) });
      setPayment({ payment_date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), billing_period: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7), amount: "", reference_number: "", note: "" });
      setProof(null); event.target.reset(); await load(); onChanged();
    } catch (err) { setError(err.message || "Could not save payment."); }
    finally { setSaving(false); }
  };
  const submitVehicle = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const uploaded = await uploadFilesToS3("branch-documents", { ...(driverPhoto ? { driverPhoto } : {}), ...(vehiclePhoto ? { vehiclePhoto } : {}) });
      await addBranchFleetItem(branch.id, { ...vehicle, ...(uploaded.driverPhoto ? { driver_photo_key: uploaded.driverPhoto } : {}), ...(uploaded.vehiclePhoto ? { vehicle_photo_key: uploaded.vehiclePhoto } : {}) });
      setVehicle({ driver_name: "", driver_phone: "", driver_license: "", vehicle_type: "", vehicle_make_model: "", vehicle_registration: "", note: "" });
      setDriverPhoto(null); setVehiclePhoto(null); event.target.reset(); await load(); onChanged();
    } catch (err) { setError(err.message || "Could not save driver and vehicle."); }
    finally { setSaving(false); }
  };
  const removePayment = async (id) => {
    if (!window.confirm("Delete this payment history record?")) return;
    try { await deleteBranchPayment(branch.id, id); await load(); onChanged(); }
    catch (err) { setError(err.message || "Could not delete payment record."); }
  };
  const removeFleet = async (id) => {
    if (!window.confirm("Remove this driver and vehicle record?")) return;
    try { await deleteBranchFleetItem(branch.id, id); await load(); onChanged(); }
    catch (err) { setError(err.message || "Could not remove fleet record."); }
  };
  const billingPeriodLabel = (period) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period || "")) return "Billing month not recorded";
    const [year, month] = period.split("-").map(Number);
    return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
  };

  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/60 p-3 sm:p-5">
    <section className="my-auto max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
      <header className="sticky top-0 z-10 flex items-start justify-between border-b border-navy/10 bg-white p-4 sm:p-6"><div><h3 className="text-lg font-extrabold text-navy">Branch records</h3><p className="mt-1 text-sm text-muted">{branch.name} · {branch.code}</p></div><button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-muted hover:bg-slate-100"><X size={20} /></button></header>
      <nav className="flex flex-wrap gap-2 border-b border-navy/10 px-4 py-3 sm:px-6">{[["electricity", "Electricity payment"], ["rent", "Rent payment"], ["fleet", "Drivers & vehicles"]].map(([value, label]) => <button key={value} type="button" onClick={() => setTab(value)} className={`rounded-full px-4 py-2 text-xs font-bold ${tab === value ? "bg-amber text-navy" : "bg-slate-100 text-navy hover:bg-slate-200"}`}>{label}</button>)}</nav>
      {error && <p role="alert" className="mx-4 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:mx-6">{error}</p>}
      <div className="grid min-w-0 gap-5 p-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:p-6">
        {tab !== "fleet" ? <>
          <form onSubmit={submitPayment} className="min-w-0 space-y-3 rounded-xl border border-navy/10 bg-slate-50 p-4"><h4 className="font-bold text-navy">Add {tab === "electricity" ? "electricity" : "rent"} payment record</h4>
            <label className={labelClass}>Bill month &amp; year<input type="month" required value={payment.billing_period} onChange={(e) => setPayment({ ...payment, billing_period: e.target.value })} className={inputClass} /></label>
            <label className={labelClass}>Payment date<input type="date" required value={payment.payment_date} onChange={(e) => setPayment({ ...payment, payment_date: e.target.value })} className={inputClass} /></label>
            <label className={labelClass}>Amount (₹)<input type="number" min="0.01" step="0.01" required value={payment.amount} onChange={(e) => setPayment({ ...payment, amount: e.target.value })} className={inputClass} /></label>
            <label className={labelClass}>Receipt / transaction number<input value={payment.reference_number} onChange={(e) => setPayment({ ...payment, reference_number: e.target.value })} className={inputClass} /></label>
            <label className={labelClass}>Notes<input value={payment.note} onChange={(e) => setPayment({ ...payment, note: e.target.value })} className={inputClass} /></label>
            <label className={labelClass}>Payment receipt<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setProof(e.target.files?.[0] || null)} className={inputClass} /></label>
            <button disabled={saving} className="w-full rounded-lg bg-amber px-4 py-2.5 text-sm font-bold text-navy disabled:opacity-60">{saving ? "Saving…" : "Save payment"}</button>
          </form>
          <div className="min-w-0 space-y-3"><h4 className="font-bold text-navy">{tab === "electricity" ? "Electricity" : "Rent"} payment history</h4>{loading ? <p className="text-sm text-muted">Loading history…</p> : payments.length ? payments.map((item) => <article key={item.id} className="min-w-0 rounded-xl border border-navy/10 p-3 text-sm"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold text-navy">₹{Number(item.amount).toLocaleString("en-IN")}</p><p className="mt-1 text-xs font-semibold text-emerald-700">Bill paid for: {billingPeriodLabel(item.billing_period)}</p><p className="text-xs text-muted">Paid on {String(item.payment_date).slice(0, 10)}{item.reference_number ? ` · Ref ${item.reference_number}` : ""}</p></div><button type="button" onClick={() => removePayment(item.id)} className="text-xs font-semibold text-red-600">Delete</button></div>{item.note && <p className="mt-2 break-words text-xs text-muted">{item.note}</p>}{item.proof_url && <a href={item.proof_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex text-xs font-semibold text-amber">Open receipt</a>}</article>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-muted">No payment records yet.</p>}</div>
        </> : <>
          <form onSubmit={submitVehicle} className="min-w-0 space-y-3 rounded-xl border border-navy/10 bg-slate-50 p-4"><h4 className="font-bold text-navy">Add driver and vehicle</h4>
            <label className={labelClass}>Driver name<input required minLength={2} value={vehicle.driver_name} onChange={(e) => setVehicle({ ...vehicle, driver_name: e.target.value })} className={inputClass} /></label>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2"><label className={labelClass}>Driver phone<input value={vehicle.driver_phone} onChange={(e) => setVehicle({ ...vehicle, driver_phone: e.target.value })} className={inputClass} /></label><label className={labelClass}>Driving licence<input value={vehicle.driver_license} onChange={(e) => setVehicle({ ...vehicle, driver_license: e.target.value })} className={inputClass} /></label></div>
            <label className={labelClass}>Vehicle type<input placeholder="Car, van, pickup…" value={vehicle.vehicle_type} onChange={(e) => setVehicle({ ...vehicle, vehicle_type: e.target.value })} className={inputClass} /></label>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2"><label className={labelClass}>Make / model<input value={vehicle.vehicle_make_model} onChange={(e) => setVehicle({ ...vehicle, vehicle_make_model: e.target.value })} className={inputClass} /></label><label className={labelClass}>Registration number<input value={vehicle.vehicle_registration} onChange={(e) => setVehicle({ ...vehicle, vehicle_registration: e.target.value })} className={inputClass} /></label></div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2"><label className={labelClass}>Driver photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setDriverPhoto(e.target.files?.[0] || null)} className={inputClass} /></label><label className={labelClass}>Vehicle photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setVehiclePhoto(e.target.files?.[0] || null)} className={inputClass} /></label></div>
            <label className={labelClass}>Notes<input value={vehicle.note} onChange={(e) => setVehicle({ ...vehicle, note: e.target.value })} className={inputClass} /></label>
            <button disabled={saving} className="w-full rounded-lg bg-amber px-4 py-2.5 text-sm font-bold text-navy disabled:opacity-60">{saving ? "Saving…" : "Save driver & vehicle"}</button>
          </form>
          <div className="min-w-0 space-y-3"><h4 className="font-bold text-navy">Branch drivers ({fleet.filter((item) => item.status === "active").length})</h4>{loading ? <p className="text-sm text-muted">Loading driver records…</p> : fleet.length ? fleet.map((item) => <article key={item.id} className="min-w-0 rounded-xl border border-navy/10 p-3"><div className="flex min-w-0 items-start gap-3">{item.driver_photo_url ? <img src={item.driver_photo_url} alt={item.driver_name} className="h-14 w-14 shrink-0 rounded-full object-cover" /> : <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-amber-soft text-xs font-bold text-navy">Driver</div>}<div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-2"><p className="font-bold text-navy">{item.driver_name}</p><button type="button" onClick={() => removeFleet(item.id)} className="text-xs font-semibold text-red-600">Remove</button></div><p className="break-words text-xs text-muted">{[item.driver_phone, item.driver_license && `Licence ${item.driver_license}`].filter(Boolean).join(" · ") || "No driver contact/licence details"}</p><p className="mt-1 break-words text-xs text-navy">{[item.vehicle_type, item.vehicle_make_model, item.vehicle_registration].filter(Boolean).join(" · ") || "Vehicle details not added"}</p></div></div>{item.vehicle_photo_url && <a href={item.vehicle_photo_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-amber"><img src={item.vehicle_photo_url} alt="Vehicle" className="h-12 w-16 rounded object-cover" />View vehicle photo</a>}{item.note && <p className="mt-2 break-words text-xs text-muted">{item.note}</p>}</article>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-muted">No drivers or vehicles recorded yet.</p>}</div>
        </>}
      </div>
    </section>
  </div>;
}

function InstallationsTab({ location }) {
  const { user } = useAuth();
  const canViewTechnicalAssignment = isTejashHrEmployee(user);
  const canDeleteRecords = user?.role === "owner" || isTejashHrEmployee(user);
  const canView = hasActionPermission(user, "installations", "view");
  const canEdit = hasActionPermission(user, "installations", "edit");
  const canDownload = hasActionPermission(user, "installations", "download");
  const canExport = hasActionPermission(user, "installations", "export");
  const [items, setItems] = useState([]);
  const [updateEmployees, setUpdateEmployees] = useState([]);
  const [locationCounts, setLocationCounts] = useState(null);
  const [totalInstallationCount, setTotalInstallationCount] = useState(null);
  const [installationStatusCounts, setInstallationStatusCounts] = useState({});
  const [installationTypes, setInstallationTypes] = useState([]);
  const [installationPartnerOptions, setInstallationPartnerOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const listRequestId = useRef(0);
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [phoneFilter, setPhoneFilter] = useState("");
  const [partnerFilter, setPartnerFilter] = useState("");
  const [updatedByFilter, setUpdatedByFilter] = useState("");
  const [workList, setWorkList] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const load = async (searchValue = search) => {
    const requestId = ++listRequestId.current;
    setLoading(true);
    try {
      const partnerIsType = partnerFilter.startsWith("type:");
      const canFilterByUpdater = user?.role === "owner" || isHrEmployee(user);
      const selectedUpdaterName = updateEmployees.find((employee) => String(employee.id) === String(updatedByFilter))?.name || "";
      const params = { search: searchValue.trim(), name: nameFilter.trim(), email: emailFilter.trim(), phone: phoneFilter.trim(), partner: partnerIsType ? "" : partnerFilter, partnerType: partnerIsType ? partnerFilter.slice(5) : "", fromDate, toDate, sortBy, sortOrder, updatedBy: canFilterByUpdater ? updatedByFilter : "", updatedByName: canFilterByUpdater ? selectedUpdaterName : "", status: statusFilter, installationType: typeFilter, location: locationFilter, limit: "500" };
      if (user?.role === "employee" && workList === "updated") params.updatedBy = String(user.id);
      if (user?.role === "employee" && workList === "remaining") params.updatedByNot = "1";
      const res = await listInstallations(location, params);
      if (requestId !== listRequestId.current) return;
      setItems(res.data.items || []);
    } catch (err) {
      console.error(err);
      alert(err.message || "Could not load installations.");
    } finally {
      if (requestId === listRequestId.current) setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, [location, search, nameFilter, emailFilter, phoneFilter, partnerFilter, fromDate, toDate, sortBy, sortOrder, updatedByFilter, workList, statusFilter, typeFilter, locationFilter]);

  useEffect(() => {
    if (!(user?.role === "owner" || isHrEmployee(user) || hasActionPermission(user, "partners", "view"))) return undefined;
    let active = true;
    (async () => {
      try {
        const firstPage = await apiFetch("/admin/partners?limit=100&page=1");
        const allPartners = [...(firstPage.data.items || [])];
        const pageCount = Number(firstPage.data.pages || 1);
        if (pageCount > 1) {
          const remainingPages = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) =>
            apiFetch(`/admin/partners?limit=100&page=${index + 2}`)
          ));
          remainingPages.forEach((response) => allPartners.push(...(response.data.items || [])));
        }
        const roleOrder = { super_vendor: 0, vendor: 1, sub_vendor: 2, sub_vendor_commission: 2, dealer: 3 };
        const roleLabels = { super_vendor: "Super-vendor", vendor: "Vendor", sub_vendor: "Sub-vendor", sub_vendor_commission: "Sub-vendor", dealer: "Dealer" };
        const namedOptions = allPartners.flatMap((partner) => {
          const role = String(partner.partner_type || "").toLowerCase();
          if (!roleLabels[role]) return [];
          return [...new Set([partner.company_name, partner.contact_name].map((name) => String(name || "").trim()).filter(Boolean))]
            .map((name) => ({ value: name, label: `${name} — ${roleLabels[role]} · ${Number(partner.application_count || 0)} applications`, roleOrder: roleOrder[role] }));
        });
        const uniqueOptions = [...new Map(namedOptions.map((option) => [`${option.value.toLowerCase()}|${option.roleOrder}`, option])).values()]
          .sort((left, right) => left.roleOrder - right.roleOrder || left.value.localeCompare(right.value));
        const roleOptions = [
          { value: "type:super_vendor", label: "All Super-vendors", roleOrder: -1 },
          { value: "type:vendor", label: "All Vendors", roleOrder: -1 },
          { value: "type:sub_vendor", label: "All Sub-vendors / Dealers", roleOrder: -1 },
        ];
        if (active) setInstallationPartnerOptions([...roleOptions, ...uniqueOptions]);
      } catch (error) {
        console.error("Could not load partners for the installation filter.", error);
      }
    })();
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    let active = true;
    listUsers({ role: "employee" })
      .then((res) => { if (active) setUpdateEmployees(res.data.items || []); })
      .catch((err) => console.error("Could not load employees for the updater filter.", err));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const selectedLocation = locationFilter || location;
    const statsQuery = selectedLocation ? `?location=${encodeURIComponent(selectedLocation)}` : "";
    apiFetch(`/installations/stats/overview${statsQuery}`)
      .then((res) => { if (active) { setLocationCounts(res.data.byLocation || null); setTotalInstallationCount(Number(res.data.total || 0)); setInstallationStatusCounts(res.data.byStatus || {}); setInstallationTypes(res.data.installationTypes || []); } })
      .catch((err) => console.error(err));
    return () => { active = false; };
  }, [location, locationFilter]);

  const title = location ? `${locationLabel(location)} Installations` : "All Installations";
  const filteredItems = applyDateSort(items.filter((item) =>
    [item.customer_name, item.phone, item.location, item.installation_type, item.city, item.status, item.last_updated_by_name]
      .some((value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase())) &&
    (!nameFilter || String(item.customer_name || "").toLowerCase().includes(nameFilter.trim().toLowerCase())) &&
    (!emailFilter || String(item.email || "").toLowerCase().includes(emailFilter.trim().toLowerCase())) &&
    (!phoneFilter || String(item.phone || "").toLowerCase().includes(phoneFilter.trim().toLowerCase())) &&
    (!partnerFilter || (partnerFilter.startsWith("type:")
      ? ({ "type:super_vendor": item.super_vendor_name, "type:vendor": item.vendor_name, "type:sub_vendor": item.sub_vendor_name }[partnerFilter] || "")
      : [item.super_vendor_name, item.vendor_name, item.sub_vendor_name, item.sales_executive_name].some((name) => String(name || "").trim().toLowerCase() === partnerFilter.trim().toLowerCase()))) &&
    (!statusFilter || item.status === statusFilter) &&
    (!typeFilter || item.installation_type === typeFilter) &&
    (!locationFilter || item.location === locationFilter)
  ), { fromDate, toDate, sortBy, sortOrder, nameKey: "customer_name" });
  const activeFilterCount = Number(Boolean(nameFilter)) + Number(Boolean(emailFilter)) + Number(Boolean(phoneFilter)) + Number(Boolean(partnerFilter)) + Number(Boolean(updatedByFilter)) + Number(Boolean(statusFilter)) + Number(Boolean(typeFilter)) + Number(Boolean(locationFilter)) + Number(Boolean(fromDate)) + Number(Boolean(toDate));
  return <div className="space-y-4">
    <h2 className="text-xl font-extrabold text-navy">{title}</h2>
    {user?.role === "employee" && <div className="flex flex-wrap gap-2" role="tablist" aria-label="Installation update lists">
      { [["all", "All records"], ["updated", "Updated by me"], ["remaining", "Not updated by me"]].map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={workList === key} onClick={() => setWorkList(key)} className={`rounded-lg border px-4 py-2 text-sm font-semibold ${workList === key ? "border-amber bg-amber-soft text-navy" : "border-navy/15 bg-white text-muted hover:border-amber"}`}>{label}</button>)}
      <span className="self-center text-xs text-muted">{filteredItems.length} records</span>
    </div>}
    <div className={`grid grid-cols-2 gap-3 ${location ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" : "sm:grid-cols-3"}`}>
      {location ? <>
        {[
          [`Total Installations - ${locationLabel(location)}`, totalInstallationCount],
          ["Installation Pending", installationStatusCounts.pending],
          ["Reviewed", installationStatusCounts.reviewed],
          ["Stock Forwarded to Customer Home", installationStatusCounts.stock_forwarded_to_customer_home],
          [`Total Installation Fully Completed - ${locationLabel(location)}`, installationStatusCounts.completed],
        ].map(([label, value]) => <div key={label} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-navy">{Number(value || 0)}</p></div>)}
      </> : <>
        <div className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">Total Installations</p><p className="mt-2 text-2xl font-extrabold text-navy">{totalInstallationCount ?? "—"}</p></div>
        {[["Odisha Installations", "odisha"], ["West Bengal Installations", "west_bengal"], ["Assam Installations", "assam"], ["Uttar Pradesh Installations", "uttar_pradesh"], ["Maharashtra Installations", "maharashtra"]].map(([label, key]) => <div key={key} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-navy">{locationCounts?.[key] ?? "—"}</p></div>)}
      </>}
    </div>
    <div className="flex w-full flex-wrap gap-3">
      <div className="relative min-w-[240px] flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); load(event.currentTarget.value); } }} placeholder="Search installations..." className="w-full rounded-lg border border-navy/15 py-2.5 pl-9 pr-3.5 text-sm focus:border-amber focus:outline-none" />
      </div>
      <button onClick={() => load(search)} disabled={loading} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">Search</button>
      {loading && items.length > 0 && <span role="status" className="self-center text-xs text-muted">Updating results…</span>}
      <button onClick={() => setShowFilters((open) => !open)} className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold ${showFilters || activeFilterCount ? "border-amber bg-amber-soft text-navy" : "border-navy/15 bg-white text-navy hover:border-amber"}`}><Filter size={14} /> Filters{activeFilterCount > 0 && <span className="rounded-full bg-amber px-2 text-xs">{activeFilterCount}</span>}</button>
      <button onClick={async () => { await load(); const selectedLocation = locationFilter || location; const statsQuery = selectedLocation ? `?location=${encodeURIComponent(selectedLocation)}` : ""; const statsRes = await apiFetch(`/installations/stats/overview${statsQuery}`); setLocationCounts(statsRes.data.byLocation || null); setTotalInstallationCount(Number(statsRes.data.total || 0)); setInstallationStatusCounts(statsRes.data.byStatus || {}); setInstallationTypes(statsRes.data.installationTypes || []); }} disabled={loading} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60">Refresh</button>
      {canExport && <button onClick={async () => {
        try {
          const params = new URLSearchParams();
          const selectedLocation = locationFilter || location;
          if (selectedLocation) params.set("location", selectedLocation === "west_bengal" ? "kolkata" : selectedLocation);
          if (search.trim()) params.set("search", search.trim());
          if (nameFilter.trim()) params.set("name", nameFilter.trim());
          if (emailFilter.trim()) params.set("email", emailFilter.trim());
          if (phoneFilter.trim()) params.set("phone", phoneFilter.trim());
          if (partnerFilter.startsWith("type:")) params.set("partnerType", partnerFilter.slice(5));
          else if (partnerFilter) params.set("partner", partnerFilter);
          if (updatedByFilter.trim()) {
            params.set("updatedBy", updatedByFilter.trim());
            const selectedUpdaterName = updateEmployees.find((employee) => String(employee.id) === String(updatedByFilter))?.name;
            if (selectedUpdaterName) params.set("updatedByName", selectedUpdaterName);
          }
          if (user?.role === "employee" && workList === "updated") params.set("updatedBy", String(user.id));
          if (user?.role === "employee" && workList === "remaining") params.set("updatedByNot", "1");
          if (statusFilter) params.set("status", statusFilter);
          if (typeFilter) params.set("installationType", typeFilter);
          if (fromDate) params.set("fromDate", fromDate);
          if (toDate) params.set("toDate", toDate);
          params.set("sortBy", sortBy);
          params.set("sortOrder", sortOrder);
          await downloadCsvExport(`/installations/export.csv?${params}`, "installations.csv");
        } catch (error) { window.alert(error.message || "Could not download installations."); }
      }} className="inline-flex items-center gap-2 rounded-lg border border-amber bg-white px-4 py-2.5 text-sm font-bold text-navy hover:bg-amber-soft"><Download size={15} /> Download Excel</button>}
    </div>
    {showFilters && <div className="grid gap-3 rounded-2xl border border-navy/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
      <FilterInput label="Name" value={nameFilter} onChange={setNameFilter} />
      <FilterInput label="Email" value={emailFilter} onChange={setEmailFilter} />
      <FilterInput label="Phone Number" value={phoneFilter} onChange={setPhoneFilter} />
      {(user?.role === "owner" || isHrEmployee(user) || hasActionPermission(user, "partners", "view")) && <SearchableFilterSelect label="Partner" value={partnerFilter} onChange={setPartnerFilter} options={installationPartnerOptions} placeholder="All partners" searchPlaceholder="Search vendor or partner name..." />}
      {(user?.role === "owner" || isHrEmployee(user)) && <SearchableFilterSelect label="Updated by employee" value={updatedByFilter} onChange={setUpdatedByFilter} options={updateEmployees.map((employee) => ({ value: String(employee.id), label: employee.name }))} placeholder="All employees" searchPlaceholder="Search employee name..." />}
      <SearchableFilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={INSTALLATION_STATUSES.map((status) => ({ ...status, count: Number(installationStatusCounts[status.value] || 0) }))} placeholder="All statuses" placeholderCount={totalInstallationCount} />
      <SearchableFilterSelect label="System Type" value={typeFilter} onChange={setTypeFilter} options={installationTypes.map((value) => ({ value, label: value }))} placeholder="All types" searchPlaceholder="Search installation type..." />
      <SearchableFilterSelect label="Location" value={locationFilter} onChange={setLocationFilter} options={SERVICE_LOCATIONS.map(({ key, label }) => ({ value: key, label }))} placeholder="All locations" searchPlaceholder="Search location..." />
      <FilterInput label="From Date" type="date" value={fromDate} onChange={setFromDate} />
      <FilterInput label="To Date" type="date" value={toDate} onChange={setToDate} />
      <FilterSelect label="Sort By" value={sortBy} onChange={setSortBy} options={[{ value: "created_at", label: "Date Created" }, { value: "updated_at", label: "Last Updated" }, { value: "customer_name", label: "Customer Name" }, { value: "status", label: "Status" }]} placeholder="Sort by" />
      <FilterSelect label="Sort Order" value={sortOrder} onChange={setSortOrder} options={[{ value: "desc", label: "Newest / Z→A" }, { value: "asc", label: "Oldest / A→Z" }]} placeholder="Order" />
      <button onClick={() => { setNameFilter(""); setEmailFilter(""); setPhoneFilter(""); setPartnerFilter(""); setUpdatedByFilter(""); setStatusFilter(""); setTypeFilter(""); setLocationFilter(""); setFromDate(""); setToDate(""); setSortBy("created_at"); setSortOrder("desc"); }} className="justify-self-start text-xs font-semibold text-amber">Reset filters</button>
    </div>}
    {loading && items.length === 0 ? (
      <div role="status" className="flex justify-center rounded-xl border border-navy/10 bg-white p-8"><Loader2 className="animate-spin text-amber" /></div>
    ) : filteredItems.length === 0 ? (
      <p className="rounded-xl border border-navy/10 bg-white p-6 text-center text-sm text-muted">
        {search || activeFilterCount ? "No matching installations found for these filters." : "No installation submissions found."}
      </p>
    ) : (
      <div className="overflow-x-auto rounded-2xl border border-navy/10 bg-white">
        <table className="w-full min-w-[1250px] text-sm">
          <thead>
            <tr className="border-b border-navy/10 text-left text-xs font-semibold text-muted">
              <th className="p-3">Created</th>
              <th className="p-3">Updated</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Location</th>
              <th className="p-3">Installation</th>
              <th className="p-3 whitespace-nowrap">Sales Executive</th>
              <th className="p-3 whitespace-nowrap">Updated By / At</th>
              <th className="p-3">City</th>
              {canViewTechnicalAssignment && <th className="p-3 whitespace-nowrap">Technician Assigned</th>}
              <th className="p-3">Status</th>
              {(canView || canEdit) && <th className="p-3">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item) => {
              return (
                <tr key={item.id} className="border-b border-navy/5">
                  <td className="p-3 text-xs whitespace-nowrap">{formatDateTime(item.created_at)}</td>
                  <td className="p-3 text-xs whitespace-nowrap">{item.updated_at ? formatDateTime(item.updated_at) : "—"}</td>
                  <td className="p-3 font-semibold text-navy">{item.customer_name}</td>
                  <td className="p-3 whitespace-nowrap">{item.phone}</td>
                  <td className="p-3 capitalize">{item.location}</td>
                  <td className="p-3">{item.installation_type || "—"}</td>
                  <td className="p-3 whitespace-nowrap">{item.sales_executive_name || "-"}</td>
                  <td className="p-3 text-xs text-muted whitespace-nowrap">{item.last_updated_by_name ? <><span className="block font-semibold text-navy">{item.last_updated_by_name}</span>{formatDateTime(item.last_updated_by_at)}</> : "Not edited"}</td>
                  <td className="p-3">{item.city || "—"}</td>
                  {canViewTechnicalAssignment && <td className="p-3 whitespace-nowrap">{item.technical_assignee_name ? <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{item.technical_assignee_name}</span> : <span className="text-xs text-muted">Not assigned</span>}</td>}
                  <td className="p-3">{item.last_updated_by_name ? <StatusBadge status={item.status} /> : null}</td>
                  {(canView || canEdit || canDeleteRecords) && <td className="p-3 whitespace-nowrap">{canView && <Link to={`${user?.role === "employee" ? "/employee" : "/admin"}/installations/${item.id}`} className="text-xs font-semibold text-amber">View</Link>}{canEdit && <button onClick={() => setSelected({ id: item.id, mode: "edit" })} className="ml-3 text-xs font-semibold text-blue-600">Edit</button>}{canDeleteRecords && <OwnerTrashButton type="installations" id={item.id} />}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
    {selected && <InstallationModal id={selected.id} initialMode={selected.mode} canEdit={canEdit} canDownload={canDownload} onClose={() => setSelected(null)} onSaved={async () => { setSelected(null); await load(); }} />}
  </div>;
}

const recordTimestamp = (value) => {
  if (!value) return NaN;
  return new Date(String(value).replace(" ", "T")).getTime();
};

function applyDateSort(items, { fromDate, toDate, sortBy, sortOrder, nameKey = "name" }) {
  const from = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : -Infinity;
  const to = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : Infinity;
  const field = sortBy === "name" ? nameKey : sortBy || "created_at";
  return items.filter((item) => {
    const timestamp = recordTimestamp(item.created_at);
    return (!fromDate && !toDate) || (Number.isFinite(timestamp) && timestamp >= from && timestamp <= to);
  }).slice().sort((a, b) => {
    const left = field === "name" ? a[nameKey] : a[field];
    const right = field === "name" ? b[nameKey] : b[field];
    const comparison = field.endsWith("_at")
      ? recordTimestamp(left) - recordTimestamp(right)
      : String(left ?? "").localeCompare(String(right ?? ""), undefined, { numeric: true, sensitivity: "base" });
    return (sortOrder === "asc" ? 1 : -1) * (Number.isNaN(comparison) ? 0 : comparison);
  });
}

function InstallationModal({ id, initialMode, canEdit, canDownload, onClose, onSaved }) {
  const [item, setItem] = useState(null);
  const [form, setForm] = useState(null);
  const [files, setFiles] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState(initialMode);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    getInstallation(id)
      .then((res) => {
        if (!active) return;
        const x = res.data.installation;
        if (!x) throw new Error("Installation record was not found.");
        setItem(x);
        setStatus(x.status || "");
        setForm({ location: x.location || "", customerName: x.customer_name || "", phone: x.phone || "", email: x.email || "", gender: x.gender || "", companyName: x.company_name || "", contactPerson: x.contact_person || "", installationType: x.installation_type || "", installationDate: x.installation_date || "", electricianName: x.electrician_name || "", technicianName: x.technician_name || "", solarPanelType: x.solar_panel_type || "", connectionType: x.connection_type || "", superVendorName: x.super_vendor_name || "", vendorName: x.vendor_name || "", subVendorName: x.sub_vendor_name || "", salesExecutiveName: x.sales_executive_name || "", state: x.state || "", address: x.address || "", city: x.city || "", pincode: x.pincode || "", notes: x.notes || "" });
      })
      .catch((err) => { if (active) setLoadError(err.message || "Could not load installation details."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, reloadKey]);

  if (loading) return <div className="fixed inset-0 z-50 grid place-items-center bg-navy/60 backdrop-blur-sm"><Loader2 className="animate-spin text-amber" /></div>;
  if (loadError) return <div className="fixed inset-0 z-50 grid place-items-center bg-navy/60 p-4 backdrop-blur-sm"><div role="alert" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h3 className="text-lg font-bold text-navy">Could not open installation</h3><p className="mt-2 text-sm text-red-700">{loadError}</p><div className="mt-5 flex justify-end gap-3"><button onClick={onClose} className="rounded-full border border-navy/20 px-4 py-2 text-sm font-semibold text-navy">Close</button><button onClick={() => setReloadKey((key) => key + 1)} className="rounded-full bg-amber px-4 py-2 text-sm font-bold text-navy">Try again</button></div></div></div>;
  if (!form || !item) return null;

  const editing = canEdit && mode === "edit";
  const sections = [
    { title: "Customer Details", icon: Users, fields: [["customerName", "Customer Name"], ["phone", "Phone"], ["email", "Email", "email"], ["gender", "Gender"], ["companyName", "Company"], ["contactPerson", "Contact Person"]] },
    { title: "Partner & Sales Network", icon: Handshake, fields: [["superVendorName", "Super-vendor"], ["vendorName", "Vendor"], ["subVendorName", "Sub-vendor"], ["salesExecutiveName", "Sales Executive"]] },
    { title: "Installation Details", icon: Wrench, fields: [["installationType", "Installation Type"], ["installationDate", "Installation Date", "date"], ["electricianName", "Electrician"], ["technicianName", "Technician"], ["solarPanelType", "Solar Panel Type"], ["connectionType", "Connection Type"]] },
    { title: "Site Address", icon: MapPin, fields: [["location", "Location"], ["state", "State"], ["address", "Address"], ["city", "City"], ["pincode", "PIN Code"]] },
  ];
  const inputClass = "mt-1.5 w-full rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm font-semibold text-navy transition focus:border-amber focus:outline-none focus:ring-2 focus:ring-amber/30";
  const updateForm = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const renderField = ([key, label, type]) => <label key={key} className="text-xs font-semibold text-navy/70">{label}{editing
    ? <input name={key} type={type || "text"} value={type === "date" ? String(form[key] || "").slice(0, 10) : form[key] || ""} onChange={updateForm} className={inputClass} />
    : <p className="mt-1.5 min-h-11 break-words rounded-xl bg-offwhite px-4 py-3 text-sm font-semibold text-navy">{form[key] || "—"}</p>}</label>;
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      const uploaded = Object.keys(files).length ? await uploadFilesToS3("installations", files) : {};
      await updateInstallation(id, { ...form, files: uploaded });
      if (status !== item.status) await updateInstallationStatus(id, status);
      onSaved();
    } catch (err) {
      setSaveError(err.message || "Could not save installation.");
    } finally {
      setSaving(false);
    }
  };

  return <div className="fixed inset-0 z-50 overflow-y-auto bg-navy/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
    <form onSubmit={save} className="mx-auto my-2 flex max-h-[calc(100vh-2rem)] max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
      <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-navy via-navy to-navy-light px-6 py-5">
        <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-amber/20" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber via-amber/60 to-transparent" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber text-navy shadow-sm">{editing ? <Pencil size={20} /> : <FileText size={20} />}</span><div className="min-w-0"><h3 className="text-xl font-extrabold text-white">{editing ? "Edit Installation" : "Installation Details"}</h3><p className="mt-0.5 text-xs text-white/70">{editing ? "All details can be updated. Upload a document only to replace its existing file." : `${form.customerName || "Installation"} · Installation #${item.id}`}</p></div></div>
          <div className="relative flex shrink-0 items-center gap-2">{canEdit && !editing && <button type="button" onClick={() => setMode("edit")} className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white ring-1 ring-white/25 hover:bg-white/20">Edit Details</button>}<button type="button" disabled={saving} onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/25 transition hover:bg-white/20 disabled:opacity-50"><X size={18} /></button></div>
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto bg-offwhite/60 p-5 sm:p-6">
        {saveError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">{saveError}</p>}
        {sections.map((section) => <InstallationEditSection key={section.title} icon={section.icon} title={section.title}><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{section.fields.map(renderField)}</div></InstallationEditSection>)}
        <InstallationEditSection icon={FileText} title="Customer Remarks"><label className="block text-xs font-semibold text-navy/70">Notes{editing ? <textarea name="notes" value={form.notes || ""} onChange={updateForm} rows={4} className={`${inputClass} font-normal`} /> : <p className="mt-1.5 min-h-16 whitespace-pre-wrap rounded-xl bg-offwhite px-4 py-3 text-sm text-navy">{form.notes || "—"}</p>}</label></InstallationEditSection>
        {editing && <InstallationEditSection icon={CheckCircle2} title="Installation Status"><label className="block text-xs font-semibold text-navy/70">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass}>{INSTALLATION_STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></InstallationEditSection>}
        <InstallationEditSection icon={Camera} title="Replace Documents (optional)" subtitle="Only select files you want to replace. Other uploaded documents stay unchanged.">
          <div className="mb-3 flex flex-wrap gap-2">{Object.entries(item.documents || {}).map(([name, url]) => url && canDownload ? <a key={name} href={url} target="_blank" rel="noreferrer" className="rounded-lg border border-navy/10 bg-offwhite px-3 py-2 text-xs font-semibold text-navy hover:border-amber">View {name}</a> : <span key={name} className="rounded-lg bg-offwhite px-3 py-2 text-xs text-muted">{name}{canDownload ? "" : " · no download access"}</span>)}{!Object.keys(item.documents || {}).length && <span className="text-xs text-muted">No saved documents.</span>}</div>
          {editing && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{["aadhaarPhoto", "fullSetupPhoto", "panelSerialPhoto1", "panelSerialPhoto2", "panelSerialPhoto3", "panelSerialPhoto4", "panelSerialPhoto5", "panelSerialPhoto6", "inverterSerialPhoto", "earthingPhoto1", "earthingPhoto2", "earthingPhoto3", "laCableConnectorPhoto", "earthingArresterSpikePhoto", "inverterAcdbDcdbPhoto", "batteryPhoto1", "batteryPhoto2", "otherDocument"].map((name) => <label key={name} className="min-w-0 rounded-xl border border-navy/10 bg-white px-4 py-3 text-xs font-semibold text-navy"><span className="block">{name.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase())}</span><input type="file" accept="image/*,.pdf" className="mt-2 block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-amber-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-navy" onChange={(event) => setFiles((current) => ({ ...current, [name]: event.target.files?.[0] }))} />{files[name] && <span className="mt-1 block truncate font-medium text-emerald-700">Selected: {files[name].name}</span>}</label>)}</div>}
        </InstallationEditSection>
        {item.site_latitude != null && item.site_longitude != null && <InstallationEditSection icon={MapPin} title="Site GPS Location"><p className="text-sm text-navy">Accuracy: {item.site_accuracy_m ?? "Not recorded"} m</p><a className="mt-2 inline-block text-sm font-semibold text-blue-700 underline" href={`https://maps.google.com/?q=${item.site_latitude},${item.site_longitude}`} target="_blank" rel="noreferrer">Open site on map</a></InstallationEditSection>}
      </div>

      <div className="flex shrink-0 justify-end gap-3 border-t border-navy/10 bg-white px-6 py-4">{editing ? <><button type="button" disabled={saving} onClick={onClose} className="rounded-full border border-navy/20 bg-white px-6 py-2.5 text-sm font-bold text-navy transition hover:-translate-y-0.5 hover:border-amber hover:shadow-sm disabled:opacity-60">Cancel</button><button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-full bg-amber px-6 py-2.5 text-sm font-bold text-navy shadow-sm transition hover:-translate-y-0.5 hover:bg-amber-hover hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60">{saving && <Loader2 size={16} className="animate-spin" />}{saving ? "Saving..." : "Save All Changes"}</button></> : <button type="button" onClick={onClose} className="rounded-full border border-navy/20 bg-white px-6 py-2.5 text-sm font-bold text-navy hover:border-amber">Close</button>}</div>
    </form>
  </div>;
}

function InstallationEditSection({ icon: Icon, title, subtitle, children }) {
  return <section className="rounded-2xl border border-navy/10 bg-white">
    <div className="flex items-center gap-3 border-b border-navy/10 px-5 py-3.5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-soft text-amber"><Icon size={18} /></span><div className="min-w-0"><h4 className="text-sm font-bold text-navy">{title}</h4>{subtitle && <p className="text-xs text-muted">{subtitle}</p>}</div></div>
    <div className="p-5">{children}</div>
  </section>;
}
function OtherTab() {
  const [tab, setTab] = useState("careers");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {["careers", "join-us", "contacts"].map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${
              tab === k
                ? "bg-amber text-navy"
                : "bg-white text-muted hover:text-navy"
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      <SubmissionList key={tab} type={tab} />
    </div>
  );
}

function PartnersTab() {
  return <SubmissionList type="partners" />;
}

function SubmissionList({ type }) {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const canDeleteRecords = isOwner || isTejashHrEmployee(user);
  const isHr = isHrEmployee(user);
  const canManageRecords = isOwner || isHr;
  const [items, setItems] = useState([]);
  const [partnerCounts, setPartnerCounts] = useState(null);
  const [partnerCredentials, setPartnerCredentials] = useState(null);
  const [credentialsCopied, setCredentialsCopied] = useState(false);
  const [partnerTotal, setPartnerTotal] = useState(0);
  const [partnerPage, setPartnerPage] = useState(1);
  const [loadingPage, setLoadingPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [showPartnerCreate, setShowPartnerCreate] = useState(false);
  const [showSubmissionCreate, setShowSubmissionCreate] = useState(false);
  const [showPartnerOnboard, setShowPartnerOnboard] = useState(false);
  const [showPartnerLOL, setShowPartnerLOL] = useState(false);
  const [lolPartners, setLolPartners] = useState([]);
  const [lolPartnerId, setLolPartnerId] = useState("");
  const [lolLoading, setLolLoading] = useState(false);
  const [lolSending, setLolSending] = useState(false);
  const [lolError, setLolError] = useState("");
  const [onboardItems, setOnboardItems] = useState([]);
  const [onboardLoading, setOnboardLoading] = useState(false);
  const [onboardType, setOnboardType] = useState("super_vendor");
  const [onboardPartnerId, setOnboardPartnerId] = useState("");
  const [onboardParentId, setOnboardParentId] = useState("");
  const [onboardCredentials, setOnboardCredentials] = useState(null);
  const [onboardError, setOnboardError] = useState("");
  const [onboardSaving, setOnboardSaving] = useState(false);
  const [search, setSearch] = useState("");
  const listRequestId = useRef(0);
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [systemTypeFilter, setSystemTypeFilter] = useState("");
  const [systemSizeFilter, setSystemSizeFilter] = useState("");
  const [partnerTypeFilter, setPartnerTypeFilter] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [phoneFilter, setPhoneFilter] = useState("");
  const [salesExecutiveFilter, setSalesExecutiveFilter] = useState("");
  const [salesExecutiveEmployees, setSalesExecutiveEmployees] = useState([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const isPartners = type === "partners";

  const load = async (requestedPage = 1, isPageChange = false, searchValue = search) => {
    const requestId = ++listRequestId.current;
    if (isPageChange) setLoadingPage(true);
    else {
      setLoadingPage(false);
      setLoading(true);
    }
    try {
      const query = new URLSearchParams({ limit: isPartners ? "10" : "100" });
      if (isPartners) query.set("page", String(requestedPage));
      if (isPartners && searchValue.trim()) query.set("search", searchValue.trim());
      if (isPartners && statusFilter) query.set("status", statusFilter);
      if (isPartners && locationFilter.trim()) query.set("city", locationFilter.trim());
      if (isPartners && stateFilter) query.set("location", stateFilter);
      if (isPartners && partnerTypeFilter) query.set("partnerType", partnerTypeFilter);
      if (isPartners && systemTypeFilter) query.set("systemType", systemTypeFilter);
      if (isPartners && salesExecutiveFilter) query.set("salesExecutiveId", salesExecutiveFilter);
      if (nameFilter.trim()) query.set("name", nameFilter.trim());
      if (emailFilter.trim()) query.set("email", emailFilter.trim());
      if (phoneFilter.trim()) query.set("phone", phoneFilter.trim());
      if (fromDate) query.set("fromDate", fromDate);
      if (toDate) query.set("toDate", toDate);
      query.set("sortBy", sortBy);
      query.set("sortOrder", sortOrder);
      const res = await apiFetch(`/admin/${type}?${query.toString()}`);
      if (requestId !== listRequestId.current) return;
      const pageItems = res.data.items || [];
      setItems(pageItems);
      if (isPartners) {
        setPartnerTotal(Number(res.data.total || 0));
        setPartnerPage(Number(res.data.page || requestedPage));
        const counts = await apiFetch("/admin/partners/stats");
        setPartnerCounts(counts.data || null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (requestId === listRequestId.current) {
        if (isPageChange) setLoadingPage(false);
        else {
          setLoading(false);
          setHasLoaded(true);
        }
      }
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => load(), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line
  }, [type, search, statusFilter, locationFilter, stateFilter, systemTypeFilter, partnerTypeFilter, nameFilter, emailFilter, phoneFilter, salesExecutiveFilter, fromDate, toDate, sortBy, sortOrder]);

  useEffect(() => {
    if (!isPartners) return undefined;
    let active = true;
    listUsers({ role: "employee" }).then((response) => {
      if (active) setSalesExecutiveEmployees((response.data.items || []).filter(isSalesExecutiveEmployee));
    }).catch((error) => console.error("Could not load Sales Executives for the partner filter.", error));
    return () => { active = false; };
  }, [isPartners]);

  useEffect(() => {
    if (!showPartnerOnboard || !isOwner || type !== "partners") return;
    let active = true;
    setOnboardLoading(true);
    apiFetch("/admin/partners?limit=100&status=approved")
      .then((res) => { if (active) setOnboardItems(res.data.items || []); })
      .catch((err) => { if (active) setOnboardError(err.message || "Could not load approved partners."); })
      .finally(() => { if (active) setOnboardLoading(false); });
    return () => { active = false; };
  }, [showPartnerOnboard, isOwner, type]);

  useEffect(() => {
    if (!showPartnerLOL || !isOwner || type !== "partners") return;
    let active = true;
    setLolLoading(true);
    setLolError("");
    apiFetch("/admin/partners?limit=100")
      .then((res) => { if (active) setLolPartners(res.data.items || []); })
      .catch((err) => { if (active) setLolError(err.message || "Could not load partner list."); })
      .finally(() => { if (active) setLolLoading(false); });
    return () => { active = false; };
  }, [showPartnerLOL, isOwner, type]);

  const updateStatus = async (id, status) => {
    setUpdating(true);
    try {
      const response = await apiFetch(`/admin/${type}/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      const credentials = response.data?.accountCredentials;
      if (credentials) {
        const approvedPartner = items.find((item) => Number(item.id) === Number(id));
        setPartnerCredentials({ ...credentials, partnerName: approvedPartner?.company_name || approvedPartner?.contact_name || "Partner" });
        setCredentialsCopied(false);
      }
      await load();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const isJoinUs = type === "join-us";
  const isCareers = type === "careers";
  const isContacts = type === "contacts";
  const canExportPartners = isPartners && hasActionPermission(user, "partners", "export");
  const onboardPartners = onboardItems.filter((item) => {
    return item.status === "approved";
  });
  const parentTypesByChildType = { super_vendor: [], vendor: ["super_vendor"], sub_vendor: ["vendor", "super_vendor"], dealer: ["sub_vendor"] };
  const onboardParentTypes = parentTypesByChildType[onboardType] || [];
  const onboardParentTypeLabel = onboardParentTypes.map((type) => type.replace("_", "-").replace(/^./, (letter) => letter.toUpperCase())).join(" or ");
  const onboardParents = onboardItems.filter((item) => {
    const normalizedType = item.partner_type === "sub_vendor_commission" ? "sub_vendor" : item.partner_type;
    let roles = item.partner_roles || [];
    if (typeof roles === "string") { try { roles = JSON.parse(roles); } catch { roles = []; } }
    return item.status === "approved" && onboardParentTypes.some((type) => [normalizedType, ...(Array.isArray(roles) ? roles : [])].includes(type));
  });
  const selectedOnboardPartner = onboardPartners.find((item) => String(item.id) === onboardPartnerId) || null;
  const selectedLOLPartner = lolPartners.find((item) => String(item.id) === lolPartnerId) || null;

  const handleSendPartnerLOL = async () => {
    if (!selectedLOLPartner?.email || lolSending) return;
    setLolSending(true);
    setLolError("");
    try {
      const response = await sendPartnerLOL(selectedLOLPartner.id);
      setShowPartnerLOL(false);
      setLolPartnerId("");
      window.alert(response.message || `LOL PDF sent to ${selectedLOLPartner.email}.`);
    } catch (err) {
      setLolError(err.message || "Could not send the LOL email.");
    } finally {
      setLolSending(false);
    }
  };

  const handlePartnerOnboard = async () => {
    if (!selectedOnboardPartner || onboardSaving) return;
    setOnboardSaving(true);
    setOnboardError("");
    setOnboardCredentials(null);
    try {
      let credentials;
      await apiFetch(`/admin/partners/${selectedOnboardPartner.id}`, {
        method: "PUT",
        body: JSON.stringify({ partnerType: onboardType, referredByPartnerId: onboardParentId || null }),
      });
      if (selectedOnboardPartner.partner_login_id) {
        const response = await resetPartnerPassword(selectedOnboardPartner.id);
        credentials = response.data;
      } else {
        const response = await apiFetch(`/admin/partners/${selectedOnboardPartner.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "approved" }),
        });
        credentials = response.data?.accountCredentials;
      }
      if (!credentials) throw new Error("Could not create credentials. Refresh the list and try again.");
      setOnboardCredentials(credentials);
      await load();
    } catch (err) {
      setOnboardError(err.message || "Could not onboard this partner.");
    } finally {
      setOnboardSaving(false);
    }
  };
  const availableStatuses = [...new Set(items.map((item) => item.status).filter(Boolean))].sort();
  const availableLocations = [...new Set(items.map((item) => item.location || item.city).filter(Boolean))].sort();
  const availableStates = [...new Set(items.map((item) => item.state).filter(Boolean))].sort();
  const normalizedSearch = search.trim().toLowerCase();
  const filteredItems = applyDateSort(items.filter((item) => {
    const fullName = `${item.first_name || ""} ${item.last_name || ""}`;
    const matchesSearch = !normalizedSearch || [item.id, item.name, item.full_name, item.company_name, item.contact_name, fullName, item.email, item.phone, item.phone_number, item.location, item.state, item.district, item.subject, item.message, item.status]
      .some((value) => String(value || "").toLowerCase().includes(normalizedSearch));
    const recordName = [item.name, item.full_name, item.company_name, item.contact_name, fullName].filter(Boolean).join(" ").toLowerCase();
    const partnerSystemTypes = Array.isArray(item.system_types) ? item.system_types : [];
    const normalizedPartnerType = item.partner_type === "sub_vendor_commission" ? "sub_vendor" : item.partner_type;
    const partnerRoles = Array.isArray(item.partner_roles) ? item.partner_roles : [normalizedPartnerType];
    let assignedLocations = item.assigned_locations || [];
    if (typeof assignedLocations === "string") { try { assignedLocations = JSON.parse(assignedLocations); } catch { assignedLocations = []; } }
    const normalizedAssignedLocations = (Array.isArray(assignedLocations) ? assignedLocations : []).map((location) => String(location).trim().toLowerCase().replace(/[\s-]+/g, "_"));
    const stateMatches = !stateFilter || (isPartners
      ? normalizedAssignedLocations.length
        ? normalizedAssignedLocations.includes(stateFilter.toLowerCase().replace(/[\s-]+/g, "_"))
        : String(item.state || "").trim().toLowerCase().replace(/[\s-]+/g, "_") === stateFilter.toLowerCase()
      : String(item.state || "").trim().toLowerCase() === stateFilter.toLowerCase());
    return matchesSearch && (!nameFilter || recordName.includes(nameFilter.trim().toLowerCase())) && (!emailFilter || String(item.email || "").toLowerCase().includes(emailFilter.trim().toLowerCase())) && (!phoneFilter || String(item.phone || item.phone_number || "").toLowerCase().includes(phoneFilter.trim().toLowerCase())) && (!statusFilter || item.status === statusFilter) && (!locationFilter || String(item.location || item.city || "").toLowerCase().includes(locationFilter.trim().toLowerCase())) && stateMatches && (!systemTypeFilter || partnerSystemTypes.includes(systemTypeFilter)) && (!systemSizeFilter || String(item.system_size || "") === systemSizeFilter) && (!partnerTypeFilter || partnerRoles.includes(partnerTypeFilter));
  }), { fromDate, toDate, sortBy, sortOrder, nameKey: isPartners ? "company_name" : isContacts ? "name" : "first_name" });
  const activeFilterCount = Number(Boolean(statusFilter)) + Number(Boolean(locationFilter)) + Number(Boolean(stateFilter)) + Number(Boolean(nameFilter)) + Number(Boolean(emailFilter)) + Number(Boolean(phoneFilter)) + Number(Boolean(salesExecutiveFilter)) + Number(Boolean(fromDate)) + Number(Boolean(toDate)) + Number(Boolean(systemTypeFilter)) + Number(Boolean(systemSizeFilter)) + Number(Boolean(partnerTypeFilter));

  if (loading && !hasLoaded)
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-amber" />
      </div>
    );

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-navy">{isPartners ? "Partners" : isJoinUs ? "Join Us Submissions" : isCareers ? "Career Applications" : "Contact Submissions"}</h2>
      {isPartners && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {[["Total Partners", "total"], ["Super-vendors", "super_vendor"], ["Vendors", "vendor"], ["Sub-vendors", "sub_vendor"], ["Dealers", "dealer"], ...PARTNER_LOCATIONS.map(({ key, label }) => [label, key])].map(([label, key]) => <div key={key} className="rounded-2xl border border-navy/10 bg-white p-4"><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 text-2xl font-extrabold text-navy">{partnerCounts?.[key] ?? "—"}</p></div>)}
      </div>}
      <div className="flex w-full flex-wrap gap-3">
          <div className="relative min-w-[240px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); load(1, false, event.currentTarget.value); } }} placeholder={`Search ${isPartners ? "partners" : isJoinUs ? "Join Us submissions" : isCareers ? "career applications" : "contacts"}...`} className="w-full rounded-lg border border-navy/15 py-2.5 pl-9 pr-3.5 text-sm focus:border-amber focus:outline-none" /></div>
          <button type="button" onClick={() => load(1, false, search)} disabled={loading} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">Search</button>
          <button onClick={() => setShowFilters((open) => !open)} className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold ${showFilters || activeFilterCount ? "border-amber bg-amber-soft text-navy" : "border-navy/15 bg-white text-navy hover:border-amber"}`}><Filter size={14} /> Filters{activeFilterCount > 0 && <span className="rounded-full bg-amber px-2 text-xs">{activeFilterCount}</span>}</button>
          <button onClick={() => load(1)} disabled={loading} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60">Refresh</button>
          {canExportPartners && <button onClick={async () => {
            try {
              const params = new URLSearchParams();
              const exportName = nameFilter.trim() || search.trim();
              if (exportName) params.set(search.trim() && !nameFilter.trim() ? "search" : "name", exportName);
              if (emailFilter.trim()) params.set("email", emailFilter.trim());
              if (phoneFilter.trim()) params.set("phone", phoneFilter.trim());
              if (locationFilter.trim()) params.set("city", locationFilter.trim());
              if (statusFilter) params.set("status", statusFilter);
              if (partnerTypeFilter) params.set("partnerType", partnerTypeFilter);
              if (systemTypeFilter) params.set("systemType", systemTypeFilter);
              if (salesExecutiveFilter) params.set("salesExecutiveId", salesExecutiveFilter);
              if (stateFilter) params.set("location", stateFilter);
              if (fromDate) params.set("fromDate", fromDate);
              if (toDate) params.set("toDate", toDate);
              params.set("sortBy", sortBy);
              params.set("sortOrder", sortOrder);
              await downloadCsvExport(`/admin/partners/export.csv?${params}`, "partners.csv");
            } catch (error) { window.alert(error.message || "Could not download partners."); }
          }} className="inline-flex items-center gap-2 rounded-lg border border-amber bg-white px-4 py-2.5 text-sm font-bold text-navy hover:bg-amber-soft"><Download size={15} /> Download Excel</button>}
          {isPartners && canManageRecords && <button onClick={() => setShowPartnerCreate(true)} className="flex items-center gap-1.5 rounded-full bg-amber px-4 py-2 text-sm font-bold text-navy hover:bg-amber-hover"><Plus size={14} /> Add Partner</button>}
          {(isCareers || isJoinUs) && canManageRecords && <button onClick={() => setShowSubmissionCreate(true)} className="flex items-center gap-1.5 rounded-full bg-amber px-4 py-2 text-sm font-bold text-navy hover:bg-amber-hover"><Plus size={14} /> {isCareers ? "Add Career Application" : "Add Join-Us Submission"}</button>}
          {isPartners && isOwner && <button onClick={() => { setShowPartnerLOL(true); setLolError(""); setLolPartnerId(""); }} className="flex items-center gap-1.5 rounded-full border border-navy/15 bg-white px-4 py-2 text-sm font-bold text-navy hover:border-amber"><Send size={15} /> Send LOL Mail</button>}
          {isPartners && isOwner && <button onClick={() => { setShowPartnerOnboard(true); setOnboardCredentials(null); setOnboardError(""); setOnboardPartnerId(""); }} className="flex items-center gap-1.5 rounded-full border border-amber px-4 py-2 text-sm font-bold text-navy hover:bg-amber-soft"><UserCheck size={15} /> Onboard Partner</button>}
      </div>

      {showFilters && <div className="grid gap-3 rounded-2xl border border-navy/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
        <FilterInput label="Name" value={nameFilter} onChange={setNameFilter} />
        <FilterInput label="Email" value={emailFilter} onChange={setEmailFilter} />
        <FilterInput label="Phone Number" value={phoneFilter} onChange={setPhoneFilter} />
        <FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={(isPartners ? ["new", "reviewed", "approved", "active", "inactive", "rewarded", "rejected"] : availableStatuses).map((value) => ({ value, label: isPartners && value === "new" ? "Submitted" : isPartners && value === "reviewed" ? "Under Review" : value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()) }))} placeholder="All statuses" />
        {isPartners && <FilterInput label="Location" value={locationFilter} onChange={setLocationFilter} />}
        {(isJoinUs || isCareers || isContacts) && <FilterSelect label={isContacts ? "City" : "Location"} value={locationFilter} onChange={setLocationFilter} options={availableLocations.map((value) => ({ value, label: value === "kolkata" ? "West Bengal" : value === "odisha" ? "Odisha" : value }))} placeholder="All locations" />}
        {(isJoinUs || isCareers) && <FilterSelect label="State" value={stateFilter} onChange={setStateFilter} options={availableStates.map((value) => ({ value, label: value }))} placeholder="All states" />}
        {isPartners && <FilterSelect label="Assigned Location" value={stateFilter} onChange={setStateFilter} options={PARTNER_LOCATIONS.map(({ key, label }) => ({ value: key, label }))} placeholder="All assigned locations" />}
        {isPartners && <FilterSelect label="Partner Type" value={partnerTypeFilter} onChange={setPartnerTypeFilter} options={[{ value: "super_vendor", label: "Super-vendor" }, { value: "vendor", label: "Vendor" }, { value: "sub_vendor", label: "Sub-vendor" }, { value: "dealer", label: "Dealer" }]} placeholder="All partner types" />}
        {isPartners && <FilterSelect label="Sales Executive" value={salesExecutiveFilter} onChange={setSalesExecutiveFilter} options={salesExecutiveEmployees.map((employee) => ({ value: String(employee.id), label: employee.name }))} placeholder="All Sales Executives" />}
        {isPartners && <FilterSelect label="System Type" value={systemTypeFilter} onChange={setSystemTypeFilter} options={[{ value: "on_grid", label: "On-Grid" }, { value: "hybrid", label: "Hybrid" }]} placeholder="All types" />}
        {isContacts && <FilterSelect label="System Size" value={systemSizeFilter} onChange={setSystemSizeFilter} options={[...new Set(items.map((item) => item.system_size).filter(Boolean))].sort().map((value) => ({ value, label: value }))} placeholder="All sizes" />}
        <FilterInput label="From Date" type="date" value={fromDate} onChange={setFromDate} />
        <FilterInput label="To Date" type="date" value={toDate} onChange={setToDate} />
        <FilterSelect label="Sort By" value={sortBy} onChange={setSortBy} options={[{ value: "created_at", label: "Date Created" }, { value: "updated_at", label: "Last Updated" }, { value: "name", label: "Name" }, { value: "status", label: "Status" }]} placeholder="Sort by" />
        <FilterSelect label="Sort Order" value={sortOrder} onChange={setSortOrder} options={[{ value: "desc", label: "Newest / Z→A" }, { value: "asc", label: "Oldest / A→Z" }]} placeholder="Order" />
        <button onClick={() => { setNameFilter(""); setEmailFilter(""); setPhoneFilter(""); setSalesExecutiveFilter(""); setStatusFilter(""); setLocationFilter(""); setStateFilter(""); setSystemTypeFilter(""); setSystemSizeFilter(""); setPartnerTypeFilter(""); setFromDate(""); setToDate(""); setSortBy("created_at"); setSortOrder("desc"); }} className="justify-self-start text-xs font-semibold text-amber">Reset filters</button>
      </div>}
      {filteredItems.length === 0 && <p className="rounded-xl border border-navy/10 bg-white p-6 text-center text-sm text-muted">{search || activeFilterCount ? "No matching records found." : isPartners ? "No partners found." : "No submissions."}</p>}
      {filteredItems.length > 0 && <div className="overflow-x-auto rounded-2xl border border-navy/10 bg-white">
      <table className={`w-full ${isPartners ? "min-w-[1120px]" : isCareers ? "min-w-[1180px]" : isJoinUs ? "min-w-[1180px]" : isContacts ? "min-w-[900px]" : "min-w-[760px]"} text-sm`}>
        <thead>
          <tr className="border-b border-navy/10 text-left text-xs font-semibold text-muted">
            <th className="p-3 whitespace-nowrap">ID</th>
            <th className="p-3 whitespace-nowrap">{isPartners ? "Company / Contact Person" : "Name"}</th>
            <th className="p-3 whitespace-nowrap">Phone</th>
            {isPartners && <th className="p-3 whitespace-nowrap">Applications</th>}
            {isPartners && <th className="p-3 whitespace-nowrap">Sales Executive</th>}
            {isJoinUs && <><th className="p-3 whitespace-nowrap">Location</th><th className="p-3 whitespace-nowrap">State</th><th className="p-3 whitespace-nowrap">District</th></>}
            {isCareers && <><th className="p-3 whitespace-nowrap">Location</th><th className="p-3 whitespace-nowrap">State</th><th className="p-3 whitespace-nowrap">District</th></>}
            {isPartners && <><th className="p-3 whitespace-nowrap">Partner Type</th><th className="p-3 whitespace-nowrap">Assigned Locations</th><th className="p-3 whitespace-nowrap">Referred By</th></>}
            <th className="p-3 whitespace-nowrap">Status</th>
            <th className="p-3 whitespace-nowrap">Created</th>
            {isPartners && <th className="p-3 whitespace-nowrap">Updated</th>}
            {isJoinUs && <th className="p-3 whitespace-nowrap">Updated</th>}
            {isCareers && <th className="p-3 whitespace-nowrap">Updated</th>}
            {isContacts && <th className="p-3 whitespace-nowrap">Updated</th>}
            {(isPartners || isJoinUs || isCareers || isContacts) && <th className="p-3 whitespace-nowrap">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {filteredItems.map((it) => {
            const applicantName = `${it.first_name || ""} ${it.last_name || ""}`.trim() || it.name || it.full_name || it.company_name || "-";
            return (
            <tr key={it.id} className="border-b border-navy/5">
              <td className="p-3 font-mono text-xs whitespace-nowrap">{it.id}</td>
              <td className="p-3 font-semibold text-navy whitespace-nowrap">
                {isPartners ? (
                  <div className="flex items-center gap-3">
                    {it.documentUrls?.Photo && <img src={it.documentUrls.Photo} alt={`${it.company_name || it.contact_name || "Partner"} profile`} loading="lazy" className="h-10 w-10 shrink-0 rounded-full border border-navy/10 object-cover" />}
                    <div><span>{it.company_name || "-"}</span><span className="block text-xs font-normal text-muted">{it.contact_name || "-"}</span></div>
                  </div>
                ) : applicantName}
              </td>
              <td className="p-3 whitespace-nowrap">{it.phone || it.phone_number || "-"}</td>
              {isPartners && <td className="p-3 text-center font-semibold text-navy whitespace-nowrap">{Number(it.application_count || 0)}</td>}
              {isPartners && <td className="p-3 whitespace-nowrap">{it.sales_executive_name || "Not assigned"}</td>}
              {isJoinUs && <><td className="p-3 whitespace-nowrap">{it.location || "-"}</td><td className="p-3 whitespace-nowrap">{it.state || "-"}</td><td className="p-3 whitespace-nowrap">{it.district || "-"}</td></>}
              {isCareers && <><td className="p-3 whitespace-nowrap">{it.location || "-"}</td><td className="p-3 whitespace-nowrap">{it.state || "-"}</td><td className="p-3 whitespace-nowrap">{it.district || "-"}</td></>}
              {isPartners && <><td className="p-3 whitespace-nowrap">{(Array.isArray(it.partner_roles) ? [...new Set([it.partner_type, ...it.partner_roles])] : [it.partner_type]).map((role) => ({ super_vendor: "Super-vendor", vendor: "Vendor", sub_vendor: "Sub-vendor", sub_vendor_commission: "Sub-vendor", dealer: "Dealer" })[role] || role).filter(Boolean).join(" · ") || "-"}</td><td className="p-3 whitespace-nowrap">{(() => { let locations = it.assigned_locations || []; if (typeof locations === "string") { try { locations = JSON.parse(locations); } catch { locations = []; } } return (Array.isArray(locations) ? locations : []).map((location) => partnerLocationLabel(String(location).toLowerCase().replace(/[\s-]+/g, "_"))).filter(Boolean).join(" · ") || "-"; })()}</td><td className="p-3 whitespace-nowrap">{it.referrer_company_name || it.referrer_contact_name || "Owner / Not assigned"}</td></>}
              <td className="p-3 whitespace-nowrap">
                <StatusBadge status={it.status} isPartner={isPartners} />
              </td>
              <td className="p-3 text-xs text-muted whitespace-nowrap">
                {formatDateTime(it.created_at)}
              </td>
              {isJoinUs && <td className="p-3 text-xs text-muted whitespace-nowrap"><span className="block font-semibold text-navy">{it.updated_by_name || "—"}</span>{formatDateTime(it.updated_at)}</td>}
               {isJoinUs && <td className="p-3 whitespace-nowrap"><div className="flex items-center gap-1.5"><Link to={`/admin/join-us/${it.id}`} className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-navy hover:bg-slate-200"><Eye size={13}/>View</Link>{canManageRecords && <Link to={`/admin/join-us/${it.id}?edit=1`} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"><Pencil size={13}/>Edit</Link>}{canDeleteRecords && <OwnerTrashButton type="join-us" id={it.id}/>}</div></td>}
              {isCareers && <td className="p-3 text-xs text-muted whitespace-nowrap"><span className="block font-semibold text-navy">{it.updated_by_name || "—"}</span>{formatDateTime(it.updated_at)}</td>}
               {isCareers && <td className="p-3 whitespace-nowrap"><div className="flex items-center gap-1.5"><Link to={`/admin/careers/${it.id}`} className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-navy hover:bg-slate-200"><Eye size={13}/>View</Link>{canManageRecords && <Link to={`/admin/careers/${it.id}?edit=1`} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"><Pencil size={13}/>Edit</Link>}{canDeleteRecords && <OwnerTrashButton type="careers" id={it.id}/>}</div></td>}
              {isContacts && <td className="p-3 text-xs text-muted whitespace-nowrap"><span className="block font-semibold text-navy">{it.updated_by_name || "—"}</span>{formatDateTime(it.updated_at)}</td>}
              {isContacts && <td className="p-3 whitespace-nowrap"><Link to={`/admin/contacts/${it.id}`} className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-navy hover:bg-slate-200"><Eye size={13}/>View</Link>{canDeleteRecords && <OwnerTrashButton type="contacts" id={it.id}/>}</td>}
              {isPartners && <td className="p-3 text-xs text-muted whitespace-nowrap"><span className="block font-semibold text-navy">{it.updated_by_name || "—"}</span>{formatDateTime(it.updated_at)}</td>}
              {isPartners && (
                <td className="p-3 whitespace-nowrap">
                  <div className="flex flex-wrap gap-1.5">
                    <Link to={`/admin/partners/${it.id}`} className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-navy hover:bg-slate-200"><Eye size={13} /> View</Link>
                    {canDeleteRecords && <OwnerTrashButton type="partners" id={it.id} />}
                     {canManageRecords && <><button disabled={updating} onClick={() => setSelectedPartner({ partner: it, editing: true })} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"><Pencil size={13} /> Edit</button>
                    </>}
                    {canManageRecords && it.status !== "approved" && (
                      <button
                        disabled={updating}
                        onClick={() => updateStatus(it.id, "approved")}
                        className="rounded bg-green-50 px-2 py-1 text-xs font-semibold text-green-700 hover:bg-green-100 disabled:opacity-50"
                      >
                        Approve
                      </button>
                    )}
                    {canManageRecords && it.status !== "rejected" && (
                      <button
                        disabled={updating}
                        onClick={() => updateStatus(it.id, "rejected")}
                        className="rounded bg-red-50 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    )}
                    {canManageRecords && it.status !== "reviewed" &&
                      it.status !== "approved" &&
                      it.status !== "rejected" && (
                        <button
                          disabled={updating}
                          onClick={() => updateStatus(it.id, "reviewed")}
                          className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-navy hover:bg-slate-200 disabled:opacity-50"
                        >
                          Mark Under Review
                        </button>
                      )}
                  </div>
                </td>
              )}
            </tr>
            );
          })}
        </tbody>
      </table>
      </div>
      }
      {isPartners && items.length > 0 && <div className="flex flex-col items-center gap-2 py-2 sm:flex-row sm:justify-between">
        <p className="text-xs text-muted">Showing {(partnerPage - 1) * 10 + 1} to {Math.min(partnerPage * 10, partnerTotal)} of {partnerTotal} partners</p>
        <div className="flex items-center gap-2"><button type="button" onClick={() => load(partnerPage - 1, true)} disabled={partnerPage <= 1 || loadingPage || loading} className="rounded-full border border-navy/15 bg-white px-5 py-2.5 text-sm font-bold text-navy disabled:cursor-not-allowed disabled:opacity-40">Previous</button><span className="text-xs text-muted">Page {partnerPage} of {Math.max(1, Math.ceil(partnerTotal / 10))}</span><button type="button" onClick={() => load(partnerPage + 1, true)} disabled={partnerPage >= Math.ceil(partnerTotal / 10) || loadingPage || loading} className="rounded-full border border-amber bg-white px-6 py-2.5 text-sm font-bold text-navy hover:bg-amber-soft disabled:cursor-not-allowed disabled:opacity-40">{loadingPage ? "Loading..." : "Next"}</button></div>
      </div>}
      {isPartners && canManageRecords && showPartnerCreate && <PartnerCreateModal onClose={() => setShowPartnerCreate(false)} onSaved={async () => { setShowPartnerCreate(false); await load(); }} />}
      {(isCareers || isJoinUs) && canManageRecords && showSubmissionCreate && <SubmissionCreateModal type={type} onClose={() => setShowSubmissionCreate(false)} onSaved={async () => { setShowSubmissionCreate(false); await load(); }} />}
      {isPartners && isOwner && showPartnerOnboard && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/60 p-4"><div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"><div className="flex items-start justify-between gap-4"><div><h3 className="text-lg font-extrabold text-navy">Onboard Partner</h3><p className="mt-1 text-xs text-muted">Owner assigns the partner level, referral parent, and login access here.</p></div><button onClick={() => setShowPartnerOnboard(false)} className="rounded-full p-2 text-muted hover:bg-slate-100" aria-label="Close"><X size={18} /></button></div>
        {onboardError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{onboardError}</p>}
        <label className="mt-5 block text-xs font-semibold text-navy/70">New Partner Type<select value={onboardType} onChange={(event) => { setOnboardType(event.target.value); setOnboardPartnerId(""); setOnboardParentId(""); setOnboardCredentials(null); }} className="mt-1.5 w-full rounded-lg border border-navy/15 bg-white px-3.5 py-2.5 text-sm text-navy"><option value="super_vendor">Super-vendor</option><option value="vendor">Vendor</option><option value="sub_vendor">Sub-vendor</option><option value="dealer">Dealer</option></select></label>
        {onboardParentTypes.length > 0 && <label className="mt-4 block text-xs font-semibold text-navy/70">Referred by ({onboardParentTypeLabel})<PartnerReferralPicker options={onboardParents} value={onboardParentId} onChange={setOnboardParentId} placeholder="Choose referring partner" /></label>}
        <label className="mt-4 block text-xs font-semibold text-navy/70">Approved Partner to assign<PartnerReferralPicker options={onboardPartners} value={onboardPartnerId} placeholder="Choose a partner" getOptionLabel={(partner) => `${partner.company_name || partner.contact_name} · #${partner.id} (currently ${({ super_vendor: "Super-vendor", vendor: "Vendor", sub_vendor: "Sub-vendor", sub_vendor_commission: "Sub-vendor", dealer: "Dealer" })[partner.partner_type] || partner.partner_type})`} onChange={(value) => { setOnboardPartnerId(value); const chosen = onboardPartners.find((partner) => String(partner.id) === value); if (chosen?.referred_by_partner_id) setOnboardParentId(String(chosen.referred_by_partner_id)); setOnboardCredentials(null); }} /></label>
        {onboardLoading && <p className="mt-2 text-xs text-muted">Loading approved partners…</p>}
        {!onboardLoading && !onboardPartners.length && <p className="mt-2 text-xs text-muted">No approved {{ super_vendor: "super-vendors", vendor: "vendors", sub_vendor: "sub-vendors", dealer: "dealers" }[onboardType]} found.</p>}
        {selectedOnboardPartner && <p className="mt-3 rounded-lg bg-amber-soft p-3 text-xs text-navy">{selectedOnboardPartner.partner_login_id ? `Login ${selectedOnboardPartner.partner_login_id} exists. Continue to reset its password.` : `A new login will be created for ${selectedOnboardPartner.company_name || selectedOnboardPartner.contact_name}.`}</p>}
        {onboardCredentials && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-sm font-bold text-emerald-900">Credentials ready — share securely</p><p className="mt-2 text-sm text-emerald-900">Login ID: <strong>{onboardCredentials.loginId}</strong></p><p className="mt-1 text-sm text-emerald-900">Temporary password: <strong>{onboardCredentials.password}</strong></p><p className="mt-2 text-xs text-emerald-800">The partner must change the password at first sign-in.</p><button onClick={() => navigator.clipboard?.writeText(`Login ID: ${onboardCredentials.loginId}\nTemporary password: ${onboardCredentials.password}`)} className="mt-3 rounded-full border border-emerald-300 px-4 py-2 text-xs font-bold text-emerald-900">Copy Credentials</button></div>}
        <div className="mt-6 flex justify-end gap-3"><button onClick={() => setShowPartnerOnboard(false)} className="rounded-full border border-navy/15 px-5 py-2.5 text-sm font-bold text-navy">Close</button><button onClick={handlePartnerOnboard} disabled={!selectedOnboardPartner || (onboardParentTypes.length > 0 && !onboardParentId) || onboardLoading || onboardSaving || Boolean(onboardCredentials)} className="rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-navy disabled:cursor-not-allowed disabled:opacity-50">{onboardSaving ? "Processing..." : selectedOnboardPartner?.partner_login_id ? "Reset Password" : "Create Login"}</button></div>
      </div></div>}
      {isPartners && isOwner && showPartnerLOL && <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-navy/60 p-4"><section className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="partner-lol-title"><div className="flex items-start justify-between gap-4"><div><h3 id="partner-lol-title" className="text-lg font-extrabold text-navy">Send Partner LOL</h3><p className="mt-1 text-sm text-muted">Choose the partner. A personalized LOL PDF will be emailed to their registered address.</p></div><button type="button" onClick={() => setShowPartnerLOL(false)} className="rounded-full p-2 text-muted hover:bg-slate-100" aria-label="Close"><X size={18}/></button></div>{lolError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{lolError}</p>}{lolLoading ? <div className="flex justify-center p-8"><Loader2 className="animate-spin text-amber"/></div> : <><label className="mt-5 block text-sm font-semibold text-navy">Partner<select value={lolPartnerId} onChange={(event) => setLolPartnerId(event.target.value)} className="mt-1.5 w-full rounded-lg border border-navy/15 bg-white px-3.5 py-3 text-sm"><option value="">Choose partner</option>{lolPartners.map((partner) => <option key={partner.id} value={partner.id}>{partner.company_name || partner.contact_name || `Partner ${partner.id}`} · #{partner.id}</option>)}</select></label>{selectedLOLPartner && <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm"><p><span className="font-semibold">Partner:</span> {selectedLOLPartner.contact_name || selectedLOLPartner.company_name}</p><p className="mt-1"><span className="font-semibold">Email:</span> {selectedLOLPartner.email || "No email address on record"}</p><p className="mt-2 text-xs text-muted">The attached PDF filename will include this partner's name.</p></div>}</> }<div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setShowPartnerLOL(false)} className="rounded-full border border-navy/15 px-5 py-2.5 text-sm font-bold text-navy">Cancel</button><button type="button" onClick={handleSendPartnerLOL} disabled={!selectedLOLPartner?.email || lolLoading || lolSending} className="inline-flex items-center gap-2 rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-navy disabled:cursor-not-allowed disabled:opacity-50"><Send size={15}/>{lolSending ? "Sending..." : "Send LOL PDF"}</button></div></section></div>}
      {isPartners && selectedPartner && (
        <PartnerDetailsModal
          key={`${selectedPartner.partner.id}-${selectedPartner.editing ? "edit" : "view"}`}
          partner={selectedPartner.partner}
          editing={selectedPartner.editing}
          isOwner={canManageRecords}
          onClose={() => setSelectedPartner(null)}
          onEdit={() => setSelectedPartner({ ...selectedPartner, editing: true })}
          onSaved={async () => { setSelectedPartner(null); await load(); }}
        />
      )}
      {isPartners && partnerCredentials && <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-navy/60 p-4" role="presentation">
        <section role="dialog" aria-modal="true" aria-labelledby="partner-credentials-title" className="w-full max-w-lg rounded-2xl border border-navy/10 bg-white p-6 shadow-2xl">
          <div className="flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700"><KeyRound size={21} /></div>
            <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Partner approved</p><h3 id="partner-credentials-title" className="mt-1 text-xl font-extrabold text-navy">Login credentials created</h3><p className="mt-1 text-sm text-muted">{partnerCredentials.partnerName} can now sign in with these details.</p></div>
            <button onClick={() => setPartnerCredentials(null)} className="rounded-full p-2 text-muted hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
          </div>
          <div className="mt-5 space-y-3 rounded-xl border border-navy/10 bg-slate-50 p-4">
            <div><p className="text-xs font-semibold text-muted">Login ID</p><p className="mt-1 select-all font-mono text-base font-bold text-navy">{partnerCredentials.loginId}</p></div>
            <div className="border-t border-navy/10 pt-3"><p className="text-xs font-semibold text-muted">Temporary password</p><p className="mt-1 select-all font-mono text-base font-bold text-navy">{partnerCredentials.password}</p></div>
          </div>
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-navy">Share these credentials privately. The partner will be asked to change the temporary password after signing in.</p>
          <div className="mt-5 flex flex-col-reverse justify-end gap-2 sm:flex-row">
            <button onClick={() => setPartnerCredentials(null)} className="rounded-full border border-navy/15 px-5 py-2.5 text-sm font-bold text-navy hover:bg-slate-50">Close</button>
            <button onClick={async () => { try { await navigator.clipboard.writeText(`Login ID: ${partnerCredentials.loginId}\nTemporary password: ${partnerCredentials.password}`); setCredentialsCopied(true); } catch { setCredentialsCopied(false); } }} className="inline-flex items-center justify-center gap-2 rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-navy hover:bg-amber-hover"><Copy size={15} />{credentialsCopied ? "Copied" : "Copy credentials"}</button>
          </div>
        </section>
      </div>}
    </div>
  );
}
