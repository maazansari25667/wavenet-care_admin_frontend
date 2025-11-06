"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import axiosClient from "@/lib/axiosClient";
import { useDebounce } from "use-debounce";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, PenLine, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

// Types
type Service = { id: string; name: string; createdAt: string; updatedAt: string };
type Paginated<T> = { data: T[]; total: number; page: number; pageSize: number };

export default function ServicesManager() {
  const [items, setItems] = useState<Service[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [orderBy, setOrderBy] = useState("createdAt:desc");
  const [debouncedSearch] = useDebounce(search, 400);
  const [loading, setLoading] = useState(false);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get<Paginated<Service>>("/customer-crm/services", {
        params: { page, pageSize, search: debouncedSearch || undefined, orderBy },
      });
      setItems(res.data.data);
      setTotal(res.data.total);
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to load services", description: e?.response?.data?.message ?? e?.message });
    } finally { setLoading(false); }
  }, [page, pageSize, debouncedSearch, orderBy, toast]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const openCreate = () => { setEditing(null); setName(""); setOpen(true); };
  const openEdit = (s: Service) => { setEditing(s); setName(s.name); setOpen(true); };

  const handleSave = async () => {
    if (!name.trim()) { toast({ variant: "destructive", title: "Name is required" }); return; }
    setSaving(true);
    try {
      if (editing) {
        await axiosClient.patch(`/customer-crm/services/${editing.id}`, { name });
        toast({ title: "Service updated" });
      } else {
        await axiosClient.post(`/customer-crm/services`, { name });
        toast({ title: "Service created" });
      }
      setOpen(false);
      setPage(0);
      fetchItems();
    } catch (e: any) {
      toast({ variant: "destructive", title: "Save failed", description: e?.response?.data?.message ?? e?.message });
    } finally { setSaving(false); }
  };

  const handleDelete = async (s: Service) => {
    if (!confirm(`Delete service "${s.name}"? This cannot be undone.`)) return;
    try {
      await axiosClient.delete(`/customer-crm/services/${s.id}`);
      toast({ title: "Service deleted" });
      fetchItems();
    } catch (e: any) {
      toast({ variant: "destructive", title: "Delete failed", description: e?.response?.data?.message ?? e?.message });
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <Card>
        <CardHeader className="flex items-center justify-between gap-3">
          <div>
            <CardTitle>Services</CardTitle>
            <CardDescription>Manage the services available to your company.</CardDescription>
          </div>
          <Button onClick={openCreate} className="gap-2"><Plus className="h-4 w-4" /> New Service</Button>
        </CardHeader>
        <CardContent>
          <div className="mb-3 grid gap-3 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search by name" className="pl-8" />
            </div>
            <Select value={orderBy} onValueChange={(v) => { setOrderBy(v); setPage(0); }}>
              <SelectTrigger><SelectValue placeholder="Order by" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt:desc">Newest</SelectItem>
                <SelectItem value="createdAt:asc">Oldest</SelectItem>
                <SelectItem value="name:asc">Name A→Z</SelectItem>
                <SelectItem value="name:desc">Name Z→A</SelectItem>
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
                  <TableHead>Name</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={3} className="py-10 text-center"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> Loading…</TableCell></TableRow>
                ) : items.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="py-10 text-center">No services</TableCell></TableRow>
                ) : (
                  items.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(s.createdAt).toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" className="gap-2" onClick={() => openEdit(s)}>
                            <PenLine className="h-4 w-4" /> Edit
                          </Button>
                          <Button size="sm" variant="destructive" className="gap-2" onClick={() => handleDelete(s)}>
                            <Trash2 className="h-4 w-4" /> Delete
                          </Button>
                        </div>
                      </TableCell>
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

      {/* Create/Update Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit service' : 'New service'}</DialogTitle>
            <DialogDescription>{editing ? 'Update the service name.' : 'Create a new service available to your company.'}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Wavenet Mobility" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
