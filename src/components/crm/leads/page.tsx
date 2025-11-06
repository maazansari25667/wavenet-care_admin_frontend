"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import axiosClient from "@/lib/axiosClient";
import { useDebounce } from "use-debounce";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Search, Plus, Loader2 } from "lucide-react";

// ---- Types from backend contracts ----
export type CreateLeadDto = {
  email: string;
  phone: string;
  companyName: string;
  employeeCount?: string;
  companyCount?: string;
  serviceIds: string[]; // required array of service IDs (strings)
  isContacted?: boolean;
  contactStatus?: string;
  description?: string;
  address?: string;
  systemCompanyId: number; // required relation
};

export type Lead = {
  id: string;
  email: string;
  phone: string;
  companyName: string;
  employeeCount?: string | null;
  companyCount?: string | null;
  services?: { id: string; name: string }[]; // if your API expands them
  isContacted: boolean;
  contactStatus?: string | null;
  description?: string | null;
  address?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  systemCompanyId: number;
};

export type Service = { id: string; name: string };

type Paginated<T> = { data: T[]; total: number; page: number; pageSize: number };

// ---- Component ----
export default function LeadsManager() {

  // Create form state
  const [form, setForm] = useState<CreateLeadDto>({
    email: "",
    phone: "",
    companyName: "",
    employeeCount: "",
    companyCount: "",
    serviceIds: [],
    isContacted: false,
    contactStatus: "",
    description: "",
    address: "",
    systemCompanyId: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  // Services for multi-select
  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);

  // Leads table state
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [orderBy, setOrderBy] = useState<string>("createdAt:desc");
  const [debouncedSearch] = useDebounce(search, 400);
  const [loading, setLoading] = useState(false);

  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  // Fetch services (if endpoint exists). If not, you can pass your own list via props.
  useEffect(() => {
    let ignore = false;
    (async () => {
      setServicesLoading(true);
      try {
        // If your API path differs, adjust here
        const res = await axiosClient.get<Service[]>("/customer-crm/services");
        if (!ignore) setServices(res.data ?? []);
      } catch (e) {
        // No hard failure – allow manual entry by IDs if needed
        if (!ignore) setServices([]);
      } finally { setServicesLoading(false); }
    })();
    return () => { ignore = true; };
  }, []);

  // Fetch leads
  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get<Paginated<Lead>>("/customer-crm/leads", {
        params: { page, pageSize, search: debouncedSearch || undefined, orderBy },
      });
      setLeads(res.data.data);
      setTotal(res.data.total);
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to load leads", description: e?.response?.data?.message ?? e?.message });
    } finally { setLoading(false); }
  }, [page, pageSize, debouncedSearch, orderBy, toast]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  // Create lead submit
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    // minimal client validation
    if (!form.email || !form.phone || !form.companyName || !form.systemCompanyId || form.serviceIds.length === 0) {
      toast({ variant: "destructive", title: "Missing required fields", description: "Email, phone, company, systemCompanyId and at least one service are required." });
      return;
    }
    setSubmitting(true);
    try {
      await axiosClient.post("/customer-crm/leads", {
        email: form.email,
        phone: form.phone,
        companyName: form.companyName,
        employeeCount: form.employeeCount || undefined,
        companyCount: form.companyCount || undefined,
        serviceIds: form.serviceIds,
        isContacted: form.isContacted ?? undefined,
        contactStatus: form.contactStatus || undefined,
        description: form.description || undefined,
        address: form.address || undefined,
        systemCompanyId: Number(form.systemCompanyId),
      } as CreateLeadDto);

      toast({ title: "Lead created" });
      // Reset some fields but keep systemCompanyId and serviceIds for batch entry convenience
      setForm((f) => ({
        ...f,
        email: "",
        phone: "",
        companyName: "",
        employeeCount: "",
        companyCount: "",
        description: "",
        address: "",
        contactStatus: "",
        isContacted: false,
      }));
      // refresh list to show new lead on first page
      setPage(0);
      fetchLeads();
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to create lead", description: e?.response?.data?.message ?? e?.message });
    } finally { setSubmitting(false); }
  };

  const toggleService = (id: string) => {
    setForm((f) => ({
      ...f,
      serviceIds: f.serviceIds.includes(id) ? f.serviceIds.filter((x) => x !== id) : [...f.serviceIds, id],
    }));
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 p-4 md:p-8 lg:grid-cols-3">
      {/* Create lead */}
      <Card className="lg:col-span-1 self-start">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Plus className="h-5 w-5" /> Create Lead</CardTitle>
          <CardDescription>Fill required fields and submit to add a new CRM lead.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3">
            <div className="grid gap-1">
              <Label>Email *</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" required />
            </div>
            <div className="grid gap-1">
              <Label>Phone *</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+46…" required />
            </div>
            <div className="grid gap-1">
              <Label>Company Name *</Label>
              <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Acme AB" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label>Employees</Label>
                <Input value={form.employeeCount ?? ""} onChange={(e) => setForm({ ...form, employeeCount: e.target.value })} placeholder="e.g. 25" />
              </div>
              <div className="grid gap-1">
                <Label>Sites/Companies</Label>
                <Input value={form.companyCount ?? ""} onChange={(e) => setForm({ ...form, companyCount: e.target.value })} placeholder="e.g. 3" />
              </div>
            </div>

            {/* Services multi-select */}
            <div className="grid gap-1">
              <Label>Services * {servicesLoading && <Loader2 className="ml-1 inline h-4 w-4 animate-spin" />}</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" className="justify-between">
                    {form.serviceIds.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {form.serviceIds.map((sid) => {
                          const s = services.find((x) => x.id === sid);
                          return <Badge key={sid} variant="secondary">{s?.name ?? sid}</Badge>;
                        })}
                      </div>
                    ) : (
                      <span>Select services</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64">
                  <ScrollArea className="h-56 pr-2">
                    <div className="space-y-2">
                      {services.length === 0 && (
                        <div className="text-sm text-muted-foreground">
                          No services fetched. You can still submit using IDs. Add them below, comma separated.
                        </div>
                      )}
                      {services.map((s) => (
                        <label key={s.id} className="flex cursor-pointer items-center gap-2">
                          <Checkbox checked={form.serviceIds.includes(s.id)} onCheckedChange={() => toggleService(s.id)} />
                          <span>{s.name}</span>
                        </label>
                      ))}
                    </div>
                  </ScrollArea>
                  {services.length === 0 && (
                    <div className="mt-3 grid gap-1">
                      <Label>Manual service IDs</Label>
                      <Input placeholder="id1,id2,id3" onBlur={(e) => {
                        const raw = e.target.value.trim();
                        if (!raw) return;
                        const arr = raw.split(",").map((x) => x.trim()).filter(Boolean);
                        setForm((f) => ({ ...f, serviceIds: Array.from(new Set([...f.serviceIds, ...arr])) }));
                        e.target.value = "";
                      }} />
                      <div className="text-xs text-muted-foreground">Blur the input to add IDs.</div>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid gap-1">
              <Label>System Company ID *</Label>
              <Input type="number" value={form.systemCompanyId || ""} onChange={(e) => setForm({ ...form, systemCompanyId: Number(e.target.value) })} placeholder="e.g. 42" required />
            </div>

            <Separator className="my-2" />

            <div className="grid gap-1">
              <Label>Contact Status</Label>
              <Input value={form.contactStatus ?? ""} onChange={(e) => setForm({ ...form, contactStatus: e.target.value })} placeholder="e.g. New, Connected…" />
            </div>
            <div className="grid gap-1">
              <Label>Address</Label>
              <Input value={form.address ?? ""} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Street, City" />
            </div>
            <div className="grid gap-1">
              <Label>Description</Label>
              <Textarea rows={4} value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Notes about this lead…" />
            </div>

            <Button type="submit" className="mt-2" disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create Lead
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Leads table */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Leads</CardTitle>
          <CardDescription>Create on the left. Browse & search below.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-3 grid gap-3 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search company/email/phone" className="pl-8" />
            </div>
            <Select value={orderBy} onValueChange={(v) => { setOrderBy(v); setPage(0); }}>
              <SelectTrigger><SelectValue placeholder="Order by" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt:desc">Newest</SelectItem>
                <SelectItem value="createdAt:asc">Oldest</SelectItem>
                <SelectItem value="companyName:asc">Company A→Z</SelectItem>
                <SelectItem value="companyName:desc">Company Z→A</SelectItem>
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
                  <TableHead>Company</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Services</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> Loading…</TableCell></TableRow>
                ) : leads.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center">No leads</TableCell></TableRow>
                ) : (
                  leads.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell>
                        <div className="font-medium">{l.companyName}</div>
                        <div className="text-xs text-muted-foreground">{l.address}</div>
                      </TableCell>
                      <TableCell>{l.phone}</TableCell>
                      <TableCell>{l.email}</TableCell>
                      <TableCell>
                        <div className="flex max-w-[260px] flex-wrap gap-1">
                          {(l.services ?? []).map((s) => (
                            <Badge key={s.id} variant="outline">{s.name}</Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>{l.isContacted ? (l.contactStatus ?? "Contacted") : "Not contacted"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(l.createdAt).toLocaleString()}</TableCell>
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
    </div>
  );
}

