"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import axiosClient from "@/lib/axiosClient";
import { toast } from "sonner";
import { Plus, Loader2, Pencil, Trash2, Check } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

// ---- Types ----
export type CRMAppointmentStatus = {
  id: string;
  name: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt?: string | null;
};

// ---- API helpers ----
async function apiList(): Promise<CRMAppointmentStatus[]> {
  // expected response shape: { data: CRMAppointmentStatus[] }
  const res = await axiosClient.get<{ data: CRMAppointmentStatus[] }>("/customer-crm/statuses");
  return res.data.data ?? [];
}

async function apiCreate(payload: { name: string; isDefault: boolean }) {
  return axiosClient.post("/customer-crm/statuses", payload);
}

async function apiUpdate(id: string, payload: Partial<{ name: string; isDefault: boolean }>) {
  return axiosClient.patch(`/customer-crm/statuses/${id}`, payload);
}

async function apiDelete(id: string) {
  return axiosClient.delete(`/customer-crm/statuses/${id}`);
}

// ---- Component ----
export default function CRMStatusManager() {
  const [items, setItems] = useState<CRMAppointmentStatus[]>([]);
  const [loading, setLoading] = useState(false);

  // create modal
  const [openCreate, setOpenCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDefault, setNewDefault] = useState(false);
  const [creating, setCreating] = useState(false);

  // edit modal
  const [openEdit, setOpenEdit] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDefault, setEditDefault] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // delete dialog
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const defaultId = useMemo(() => items.find((x) => x.isDefault)?.id ?? null, [items]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiList();
      setItems(data);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to load statuses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  // ------ Handlers ------
  const openCreateModal = () => {
    setNewName("");
    setNewDefault(!defaultId); // if no default exists, pre-check
    setOpenCreate(true);
  };

  const handleCreate = async () => {
    if (!newName.trim()) {
      toast.warning("Name is required");
      return;
    }
    setCreating(true);
    try {
      await apiCreate({ name: newName.trim(), isDefault: newDefault });
      toast.success("Status created");
      setOpenCreate(false);
      await fetchItems();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to create status");
    } finally { setCreating(false); }
  };

  const openEditModal = (row: CRMAppointmentStatus) => {
    setEditId(row.id);
    setEditName(row.name);
    setEditDefault(row.isDefault);
    setOpenEdit(true);
  };

  const handleEdit = async () => {
    if (!editId) return;
    if (!editName.trim()) {
      toast.warning("Name is required");
      return;
    }
    setSavingEdit(true);
    try {
      await apiUpdate(editId, { name: editName.trim(), isDefault: editDefault });
      toast.success("Status updated");
      setOpenEdit(false);
      await fetchItems();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to update status");
    } finally { setSavingEdit(false); }
  };

  const makeDefault = async (id: string) => {
    try {
      await apiUpdate(id, { isDefault: true });
      toast.success("Set as default");
      await fetchItems();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to set default");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiDelete(deleteId);
      toast.success("Deleted");
      setDeleteId(null);
      await fetchItems();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to delete");
    } finally { setDeleting(false); }
  };

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-8">
      <Card>
        <CardHeader className="flex items-center justify-between gap-3">
          <div>
            <CardTitle>CRM Appointment Statuses</CardTitle>
            <CardDescription>Create, edit, and manage statuses for CRM appointments.</CardDescription>
          </div>
          <Button className="gap-2" onClick={openCreateModal}>
            <Plus className="h-4 w-4" /> New Status
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-2xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Default</TableHead>
                  <TableHead className="w-[220px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-10 text-center">
                      <Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> Loading…
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-10 text-center text-sm text-muted-foreground">
                      No statuses yet. Click <span className="font-medium">New Status</span> to add your first one.
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell>
                        {row.isDefault ? (
                          <Badge variant="secondary" className="gap-1"><Check className="h-3.5 w-3.5" /> Default</Badge>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => makeDefault(row.id)}>Make default</Button>
                        )}
                      </TableCell>
                      <TableCell className="space-x-2">
                        <Button size="sm" variant="outline" onClick={() => openEditModal(row)}>
                          <Pencil className="mr-1.5 h-4 w-4" /> Edit
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => setDeleteId(row.id)} disabled={row.isDefault}>
                          <Trash2 className="mr-1.5 h-4 w-4" /> Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create Modal */}
      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Status</DialogTitle>
            <DialogDescription>Add a status for CRM appointments.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-1">
              <Label htmlFor="status-name">Name *</Label>
              <Input id="status-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Scheduled, Completed, No-show" />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-1">
                <div className="font-medium">Make default</div>
                <div className="text-sm text-muted-foreground">Use this status by default when creating appointments.</div>
              </div>
              <Switch checked={newDefault} onCheckedChange={setNewDefault} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Status</DialogTitle>
            <DialogDescription>Rename or change default flag.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-1">
              <Label htmlFor="edit-name">Name *</Label>
              <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-1">
                <div className="font-medium">Default</div>
                <div className="text-sm text-muted-foreground">Only one status can be default.</div>
              </div>
              <Switch checked={editDefault} onCheckedChange={setEditDefault} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenEdit(false)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={savingEdit}>
              {savingEdit && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this status?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Appointments using this status will keep the name but may appear as unknown if you delete it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

