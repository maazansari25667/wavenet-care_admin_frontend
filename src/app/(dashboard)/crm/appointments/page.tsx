"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import axiosClient from "@/lib/axiosClient";
import { useDebounce } from "use-debounce";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Plus, Search } from "lucide-react";

// ---- Types ----
type Appointment = {
  id: string;
  scheduledFor: string; // ISO
  note?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  cRMLeadsId?: string | null;
  cRMAppointmentStatusId: string;
  companyMembersId: string;
  // optional expanded relations (if backend includes them)
  status?: { id: string; name: string };
  companyMembers?: { id: string; name: string };
  CRMLeads?: { id: string; companyName: string } | null;
};

type AppointmentStatus = { id: string; name: string; isDefault: boolean };
type CompanyMember = { id: string; name: string };
type LeadLite = { id: string; companyName: string };

type Paginated<T> = { data: T[]; total: number; page: number; pageSize: number };

export default function AppointmentsManager() {
  const NONE = "__none__";
  // Table state
  const [items, setItems] = useState<Appointment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 400);
  const [orderBy, setOrderBy] = useState("scheduledFor:desc");
  const [loading, setLoading] = useState(false);

  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  // Modal state (create only)
  const [open, setOpen] = useState(false);
  const [statuses, setStatuses] = useState<AppointmentStatus[]>([]);
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [leads, setLeads] = useState<LeadLite[]>([]);
  const [leadSearch, setLeadSearch] = useState("");
  const [leadSearchDebounced] = useDebounce(leadSearch, 300);

  const [scheduledFor, setScheduledFor] = useState("");
  const [memberId, setMemberId] = useState("");
  const [statusId, setStatusId] = useState("");
  const [leadId, setLeadId] = useState<string | undefined>(undefined);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get<Paginated<Appointment>>("/customer-crm/appointments", {
        params: { page, pageSize, search: debouncedSearch || undefined, orderBy },
      });
      setItems(res.data.items);
      setTotal(res.data.total);
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to load appointments", description: e?.response?.data?.message ?? e?.message });
    } finally { setLoading(false); }
  }, [page, pageSize, debouncedSearch, orderBy, toast]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  // Load dropdown data when opening modal
  useEffect(() => {
    if (!open) return;
    let ignore = false;
    (async () => {
      try {
        const [s, m] = await Promise.all([
          axiosClient.get<AppointmentStatus[]>("/customer-crm/statuses"),
          axiosClient.get<CompanyMember[]>("/customer-crm/company-members"),
        ]);

        if (!ignore) {
          setStatuses(s.data.data);
          setMembers(m.data.data);
          const def = (s.data ?? []).find(x => x.isDefault) ?? s.data?.[0];
          setStatusId(def?.id ?? "");
          setMemberId(m.data?.[0]?.id ?? "");
        }
      } catch (e: any) {
        toast({ variant: "destructive", title: "Failed to load form data", description: e?.response?.data?.message ?? e?.message });
      }
    })();
    return () => { ignore = true; };
  }, [open, toast]);

  // Lead search in modal
  useEffect(() => {
    if (!open) return;
    let ignore = false;
    (async () => {
      try {
        const res = await axiosClient.get<Paginated<LeadLite>>("/customer-crm/leads", {
          params: { page: 0, pageSize: 10, search: leadSearchDebounced || undefined, orderBy: "createdAt:desc" },
        });
        if (!ignore) setLeads(res.data.items.map(l => ({ id: l.id, companyName: (l as any).companyName })));
      } catch (e) {
        if (!ignore) setLeads([]);
      }
    })();
    return () => { ignore = true; };
  }, [open, leadSearchDebounced]);

  const openCreate = () => {
    setScheduledFor("");
    setMemberId("");
    setStatusId("");
    setLeadId(undefined);
    setNote("");
    setLeadSearch("");
    setOpen(true);
  };

  const handleSave = async () => {
    if (!scheduledFor || !memberId || !statusId) {
      toast({ variant: "destructive", title: "Missing required fields", description: "Scheduled time, member and status are required." });
      return;
    }
    setSaving(true);
    try {
      await axiosClient.post("/customer-crm/appointments", {
        scheduledFor: new Date(scheduledFor).toISOString(),
        companyMembersId: memberId,
        cRMAppointmentStatusId: statusId,
        cRMLeadsId: leadId || undefined,
        note: note || undefined,
      });
      toast({ title: "Appointment created" });
      setOpen(false);
      setPage(0);
      fetchItems();
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to create", description: e?.response?.data?.message ?? e?.message });
    } finally { setSaving(false); }
  };

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-8">
      <Card>
        <CardHeader className="flex items-center justify-between gap-3">
          <div>
            <CardTitle>Appointments</CardTitle>
            <CardDescription>Schedule and review CRM appointments.</CardDescription>
          </div>
          <Button onClick={openCreate} className="gap-2"><Plus className="h-4 w-4" /> New Appointment</Button>
        </CardHeader>
        <CardContent>
          <div className="mb-3 grid gap-3 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search notes, lead/company" className="pl-8" />
            </div>
            <Select value={orderBy} onValueChange={(v) => { setOrderBy(v); setPage(0); }}>
              <SelectTrigger><SelectValue placeholder="Order by" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduledFor:desc">Upcoming first</SelectItem>
                <SelectItem value="scheduledFor:asc">Oldest first</SelectItem>
                <SelectItem value="createdAt:desc">Newest created</SelectItem>
                <SelectItem value="createdAt:asc">Oldest created</SelectItem>
              </SelectContent>
            </Select>
            <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(0); }}>
              <SelectTrigger><SelectValue placeholder="Page size" /></SelectTrigger>
              <SelectContent>
                {[10, 20, 50, 100].map((n) => (<SelectItem key={n} value={String(n)}>{n} / page</SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-2xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Lead</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} className="py-10 text-center"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> Loading…</TableCell></TableRow>
                ) : items.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="py-10 text-center">No appointments</TableCell></TableRow>
                ) : (
                  items.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-sm">{new Date(a.scheduledFor).toLocaleString()}</TableCell>
                      <TableCell>{a.CRMLeads?.companyName ?? "-"}</TableCell>
                      <TableCell>{a.companyMembers?.name ?? "-"}</TableCell>
                      <TableCell>{a.status?.name ?? "-"}</TableCell>
                      <TableCell className="max-w-[300px] truncate text-sm text-muted-foreground">{a.note}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-between text-sm">
            <div>Page {page + 1} of {pageCount} • {total} total</div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setPage(0)} disabled={page === 0}>First</Button>
              <Button size="sm" variant="outline" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Prev</Button>
              <Button size="sm" variant="outline" onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} disabled={page >= pageCount - 1}>Next</Button>
              <Button size="sm" variant="outline" onClick={() => setPage(pageCount - 1)} disabled={page >= pageCount - 1}>Last</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Create Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Appointment</DialogTitle>
            <DialogDescription>Schedule a follow-up with a lead and assign to a team member.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>Scheduled for *</Label>
              <Input type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} />
            </div>

            <div className="grid gap-1">
              <Label>Status *</Label>
              <Select value={statusId} onValueChange={setStatusId} >
                <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                <SelectContent>
                  {statuses.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">No statuses</div>
                  ) : (
                    statuses.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1">
              <Label>Assignee *</Label>
              <Select value={memberId} onValueChange={setMemberId}>
                <SelectTrigger><SelectValue placeholder="Select member" /></SelectTrigger>
                <SelectContent>
                  {members.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1">
              <Label>Lead (optional)</Label>
              <div className="flex gap-2">
                <Input placeholder="Search leads by company" value={leadSearch} onChange={(e) => setLeadSearch(e.target.value)} />
                <Select value={leadId ?? NONE} onValueChange={(v) => setLeadId(v === NONE ? undefined : v)}>
                  <SelectTrigger className="min-w-[220px]">
                    <SelectValue placeholder="Select lead" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem key="none" value={NONE}>None</SelectItem>
                    {leads.map(l => (
                      <SelectItem key={l.id} value={l.id}>{l.companyName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-1">
              <Label>Notes</Label>
              <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Context for the call/meeting…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

