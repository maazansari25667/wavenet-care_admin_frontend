
"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWebPhone } from "@/context/WebPhoneContext";
import axiosClient from "@/lib/axiosClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Pause,
  Play,
  Volume2,
  Settings,
  Users,
  Clock,
  Search,
  CalendarPlus,
  ArrowRightLeft,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { selectCallState, selectElapsed, selectIsRegistered, selectStatusText, webphoneActions } from "@/app/store/webphoneSlice";

// ---------------- Types ----------------
export type CRMLead = {
  id: string;
  email: string;
  phone: string;
  companyName: string;
  employeeCount?: string | null;
  companyCount?: string | null;
  services: string[]; // simplify; adapt if you have enum
  isContacted: boolean;
  contactStatus?: string | null;
  description?: string | null;
  address?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  systemCompanyId: number;
};

type Paginated<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
};

type AppointmentStatus = { id: string; name: string; isDefault: boolean };
type CompanyMember = { id: string; name: string };

// ---------------- Component ----------------
export default function AutoDialerLeads() {
  const { call, hangUp, mute, unmute, hold, unhold, setOutputVolume } = useWebPhone();
  const dispatch = useAppDispatch();
  const isRegistered = useAppSelector(selectIsRegistered);
  const callState = useAppSelector(selectCallState);
  const statusText = useAppSelector(selectStatusText);
  const elapsed = useAppSelector(selectElapsed);

  // Leads/pagination/search
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0); // QueryDto default
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [orderBy, setOrderBy] = useState<string | undefined>("createdAt:desc");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Audio UI
  const [muted, setMuted] = useState(false);
  const [onHold, setOnHold] = useState(false);
  const [volume, setVolume] = useState([80]);

  // Auto-dialer state
  const [autoDialActive, setAutoDialActive] = useState(false);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [sipCode, setSipCode] = useState<number | null>(null); // optional; if your WebPhone exposes one

  // Appointment modal
  const [apptOpen, setApptOpen] = useState(false);
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [statuses, setStatuses] = useState<AppointmentStatus[]>([]);
  const [apptLead, setApptLead] = useState<CRMLead | null>(null);
  const [apptSubmitting, setApptSubmitting] = useState(false);

  const fetchStatus = async () => {
    try {
      const [s, m] = await Promise.all([
        axiosClient.get<AppointmentStatus[]>("/customer-crm/statuses"),
        axiosClient.get<CompanyMember[]>("/customer-crm/company-members"),
      ]);
      setStatuses(s.data.data);
      setMembers(m.data.data);
    } catch (e) {
      console.warn("Failed loading appointment metadata", e);
    }
  }
  // Fetch leads
  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, any> = { page, pageSize };
      if (search) params.search = search;
      if (orderBy) params.orderBy = orderBy;
      const res = await axiosClient.get<Paginated<CRMLead>>("/customer-crm/leads", { params });
      setLeads(res.data.items);
      setTotal(res.data.total);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Failed to load leads");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, orderBy]);

  useEffect(() => {
    fetchStatus();
    fetchLeads();
  }, [fetchLeads]);

  // Audio volume wiring
  useEffect(() => { setOutputVolume?.(volume[0] / 100); }, [volume, setOutputVolume]);


  // Helpers
  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);
  const currentLead = currentIndex != null ? leads[currentIndex] : undefined;

  const nextUncontactedIndex = useCallback((startFrom: number) => {
    for (let i = startFrom; i < leads.length; i++) {
      if (!leads[i].isContacted && !!leads[i].phone) return i;
    }
    return -1;
  }, [leads]);

  // ---- Call flow ----
  const startSequence = useCallback(() => {
    if (!isRegistered) return;
    // pick first uncontacted from current page
    const idx = nextUncontactedIndex(0);
    if (idx === -1) return;
    setAutoDialActive(true);
    setCurrentIndex(idx);
    // optimistic call
    const num = leads[idx].phone.trim();
    if (!num) return;
    call(num);
    dispatch(webphoneActions.setCallState("connecting"));
    dispatch(webphoneActions.setStatus("Calling…"));
  }, [isRegistered, leads, nextUncontactedIndex, call]);

  const stopSequence = useCallback(() => {
    setAutoDialActive(false);
    setCurrentIndex(null);
  }, []);

  // End current call (manual)
  const endCall = useCallback(() => {
    hangUp();
    dispatch(webphoneActions.setCallState("ended"));
    dispatch(webphoneActions.setStatus("Call ended"));
  }, [hangUp]);

  // Mute/hold
  const toggleMute = () => { setMuted(m => { const n = !m; n ? mute() : unmute(); return n; }); };
  const toggleHold = () => { setOnHold(h => { const n = !h; n ? hold() : unhold(); return n; }); };

  // Update lead status after a call
  const updateLeadAfterCall = useCallback(async (lead: CRMLead, result: { connected: boolean; code?: number | null }) => {
    const status = result.connected ? "Connected" : `SIP_FAILURE_${result.code ?? "UNKNOWN"}`;
    try {
      await axiosClient.patch(`/customer-crm/leads/${lead.id}`, { isContacted: true, contactStatus: status });

    } catch (e) {
      // non-blocking
      console.warn("Failed to update lead", e);
    }
  }, []);

  // Drive the sequence when call states change
  const lastStateRef = useRef<string | null>(null);
  useEffect(() => {
    // detect transitions
    if (!autoDialActive || currentIndex == null) return;

    const lead = leads[currentIndex];
    // If we moved to ended from in-call/ringing/connecting, update and proceed
    if (callState === "ended" && lastStateRef.current && lastStateRef.current !== "ended") {
      const connected = lastStateRef.current === "in-call"; // rough heuristic
      updateLeadAfterCall(lead, { connected, code: sipCode });

      // move to next uncontacted
      const nextIdx = nextUncontactedIndex(currentIndex + 1);
      if (nextIdx === -1) {
        setAutoDialActive(false);
        setCurrentIndex(null);
        // refresh page to reflect updates
        fetchLeads();
      } else {
        setCurrentIndex(nextIdx);
        const num = leads[nextIdx].phone?.trim();
        if (num) {
          call(num);
          dispatch(webphoneActions.setCallState("connecting"));
          dispatch(webphoneActions.setStatus("Calling…"));
        }
      }
    }

    lastStateRef.current = callState;
  }, [callState, autoDialActive, currentIndex, leads, sipCode, nextUncontactedIndex, updateLeadAfterCall, call, fetchLeads]);

  // --------------- Appointment modal helpers ---------------
  const openAppointment = async (lead?: CRMLead) => {
    setApptLead(lead ?? null);
    setApptOpen(true);
  };

  // --------------- Render ---------------
  return (
    <div className="mx-auto max-w-7xl p-4 md:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Phone className="h-5 w-5" />
          <h1 className="text-2xl font-semibold">Contacts</h1>
          <Badge variant={isRegistered ? "default" : "destructive"}>{isRegistered ? "Registered" : "Not registered"}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Settings className="h-4 w-4" />
                Audio
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel>Volume</DropdownMenuLabel>
              <div className="px-2 py-3">
                <Slider value={volume} onValueChange={setVolume} max={100} step={1} />
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={toggleMute} className="gap-2">
                {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />} {muted ? "Unmute" : "Mute"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleHold} className="gap-2">
                {onHold ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />} {onHold ? "Resume" : "Hold"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            onClick={autoDialActive ? stopSequence : startSequence}
            disabled={!isRegistered || loading || !leads}
            className="gap-2"
          >
            {autoDialActive ? (<><PhoneOff className="h-4 w-4" /> Stop</>) : (<><Phone className="h-4 w-4" /> Start Call</>)}
          </Button>
        </div>
      </div>

      {/* Current lead panel (replaces dialpad) */}
      <AnimatePresence initial={false}>
        {autoDialActive && currentLead && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Current Lead</CardTitle>
                <CardDescription>{statusText}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">Company</Label>
                    <div className="text-lg font-medium">{currentLead.companyName}</div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">Phone</Label>
                    <div className="text-lg">{currentLead.phone}</div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">Email</Label>
                    <div>{currentLead.email}</div>
                  </div>
                </div>
                <div className="mt-4 text-sm text-muted-foreground">{currentLead.description}</div>
              </CardContent>
              <CardFooter className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => openAppointment(currentLead)} className="gap-2">
                  <CalendarPlus className="h-4 w-4" /> Create Appointment
                </Button>
                <Button variant="destructive" onClick={endCall} className="ml-auto gap-2" disabled={callState === "idle"}>
                  <PhoneOff className="h-4 w-4" /> End
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> CRM Leads</CardTitle>
          <CardDescription>Auto-dial calls one after another and updates statuses automatically</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-3 grid gap-3 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search leads" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8" />
            </div>
            <Select value={orderBy} onValueChange={setOrderBy}>
              <SelectTrigger><SelectValue placeholder="Order by" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt:desc">Newest</SelectItem>
                <SelectItem value="createdAt:asc">Oldest</SelectItem>
                <SelectItem value="companyName:asc">Company A→Z</SelectItem>
                <SelectItem value="companyName:desc">Company Z→A</SelectItem>
              </SelectContent>
            </Select>
            <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
              <SelectTrigger><SelectValue placeholder="Page size" /></SelectTrigger>
              <SelectContent>
                {[10, 20, 50, 100].map(s => (<SelectItem key={s} value={String(s)}>{s} / page</SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-2xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow><TableCell colSpan={5} className="text-center py-10">Loading…</TableCell></TableRow>
                )}
                {!loading && !leads && (
                  <TableRow><TableCell colSpan={5} className="text-center py-10">No leads</TableCell></TableRow>
                )}
                {!loading && leads && leads.map((l, i) => {
                  const active = autoDialActive && currentIndex === i;
                  return (
                    <TableRow key={l.id} className={active ? "bg-muted/40" : ""}>
                      <TableCell>
                        <div className="font-medium">{l.companyName}</div>
                        <div className="text-xs text-muted-foreground">{l.address}</div>
                      </TableCell>
                      <TableCell>{l.phone}</TableCell>
                      <TableCell>{l.email}</TableCell>
                      <TableCell>
                        {l.isContacted ? (
                          <Badge variant="secondary" className="gap-1"><CheckCircle2 className="h-3 w-3" /> {l.contactStatus ?? "Done"}</Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1"><XCircle className="h-3 w-3" /> Not contacted</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="secondary" size="sm" onClick={() => openAppointment(l)} className="gap-2">
                            <CalendarPlus className="h-4 w-4" /> Create Appointment
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => { setAutoDialActive(true); setCurrentIndex(i); call(l.phone); dispatch(webphoneActions.setCallState("connecting")); }} disabled={!isRegistered} className="gap-2">
                            <Phone className="h-4 w-4" /> Call
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-between text-sm">
            <div>Page {page + 1} of {pageCount} • {total} total</div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setPage(0)} disabled={page === 0}>First</Button>
              <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}>Prev</Button>
              <Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))} disabled={page >= pageCount - 1}>Next</Button>
              <Button size="sm" variant="outline" onClick={() => setPage(pageCount - 1)} disabled={page >= pageCount - 1}>Last</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Appointment Modal */}
      <AppointmentDialog
        open={apptOpen}
        onOpenChange={setApptOpen}
        members={members}
        statuses={statuses}
        lead={apptLead}
        onSubmit={async (payload) => {
          setApptSubmitting(true);
          try {
            await axiosClient.post("/customer-crm/appointments", payload);
            setApptOpen(false);
          } catch (e) {
            console.warn("Failed to create appointment", e);
          } finally { setApptSubmitting(false); }
        }}
        submitting={apptSubmitting}
      />
    </div>
  );
}

// ---------------- Appointment Dialog ----------------
function AppointmentDialog({ open, onOpenChange, lead, members, statuses, submitting, onSubmit }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: CRMLead | null;
  members: CompanyMember[];
  statuses: AppointmentStatus[];
  submitting: boolean;
  onSubmit: (payload: any) => Promise<void>;
}) {
  const [scheduledFor, setScheduledFor] = useState<string>("");
  const [memberId, setMemberId] = useState<string>("");
  const [statusId, setStatusId] = useState<string>("");
  const [note, setNote] = useState<string>("");

  useEffect(() => {
    console.log(open, statuses, members)
    if (open) {
      const defStatus = statuses.find(s => s.isDefault) ?? statuses[0];
      setStatusId(defStatus?.id ?? "");
      setMemberId(members[0]?.id ?? "");
      setScheduledFor("");
      setNote("");
    }
  }, [open, statuses, members]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Appointment</DialogTitle>
          <DialogDescription>Schedule a follow-up meeting{lead ? ` for ${lead.companyName}` : ""}.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1">
            <Label>Scheduled for</Label>
            <Input type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} />
          </div>
          <div className="grid gap-1">
            <Label>Assignee (Company member)</Label>
            <Select value={memberId} onValueChange={setMemberId}>
              <SelectTrigger><SelectValue placeholder="Select member" /></SelectTrigger>
              <SelectContent>
                {members.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1">
            <Label>Status</Label>
            <Select value={statusId} onValueChange={setStatusId}>
              <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
              <SelectContent>
                {statuses.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1">
            <Label>Notes</Label>
            <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Additional context…" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={submitting || !scheduledFor || !memberId || !statusId} onClick={() => onSubmit({
            scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
            companyMembersId: memberId,
            cRMAppointmentStatusId: statusId,
            cRMLeadsId: lead?.id ?? undefined,
            note: note || undefined,
          })}>{submitting ? "Creating…" : "Create"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

