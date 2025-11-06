"use client";
import React, { useCallback, useEffect, useState } from "react";
import axiosClient from "@/lib/axiosClient";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2, Search } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

// ---- Types ----
export type CompanyMember = {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string | null;
};

// ---- API helpers ----
async function apiList(params?: { search?: string }) {
  const res = await axiosClient.get<{ data: CompanyMember[] }>("/customer-crm/company-members", {
    params: {
      search: params?.search || undefined,
      orderBy: "name:asc",
    },
  });
  return res.data.data ?? [];
}

async function apiCreate(payload: { name: string }) {
  return axiosClient.post("/customer-crm/company-members", payload);
}

async function apiUpdate(id: string, payload: Partial<{ name: string }>) {
  return axiosClient.patch(`/customer-crm/company-members/${id}`, payload);
}

async function apiDelete(id: string) {
  return axiosClient.delete(`/customer-crm/company-members/${id}`);
}

// ---- Component ----
export default function CompanyMembersManager() {
  const [items, setItems] = useState<CompanyMember[]>([]);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 400);

  // create modal
  const [openCreate, setOpenCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  // edit modal
  const [openEdit, setOpenEdit] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // delete dialog
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiList({ search: debouncedSearch || undefined });
      setItems(data);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to load members");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  // ------ Handlers ------
  const openCreateModal = () => {
    setNewName("");
    setOpenCreate(true);
  };

  const handleCreate = async () => {
    if (!newName.trim()) {
      toast.warning("Name is required");
      return;
    }
    setCreating(true);
    try {
      await apiCreate({ name: newName.trim() });
      toast.success("Member created");
      setOpenCreate(false);
      await fetchItems();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to create member");
    } finally { setCreating(false); }
  };

  const openEditModal = (row: CompanyMember) => {
    setEditId(row.id);
    setEditName(row.name);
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
      await apiUpdate(editId, { name: editName.trim() });
      toast.success("Member updated");
      setOpenEdit(false);
      await fetchItems();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to update member");
    } finally { setSavingEdit(false); }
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
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to delete member");
    } finally { setDeleting(false); }
  };

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-8">
      <Card>
        <CardHeader className="flex items-center justify-between gap-3">
          <div>
            <CardTitle>Company Members</CardTitle>
            <CardDescription>Manage team members available for CRM appointments.</CardDescription>
          </div>
          <Button className="gap-2" onClick={openCreateModal}>
            <Plus className="h-4 w-4" /> New Member
          </Button>
        </CardHeader>
        <CardContent>
          <div className="mb-3">
            <div className="relative max-w-sm">
              <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search members by name"
                className="pl-8"
              />
            </div>
          </div>

          <div className="rounded-2xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="w-[220px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={2} className="py-10 text-center">
                      <Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> Loading…
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="py-10 text-center text-sm text-muted-foreground">
                      No members found.
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell className="space-x-2">
                        <Button size="sm" variant="outline" onClick={() => openEditModal(row)}>
                          <Pencil className="mr-1.5 h-4 w-4" /> Edit
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => setDeleteId(row.id)}>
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
            <DialogTitle>New Member</DialogTitle>
            <DialogDescription>Add a team member to your company.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-1">
              <Label htmlFor="member-name">Name *</Label>
              <Input id="member-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Alice Andersson" />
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
            <DialogTitle>Edit Member</DialogTitle>
            <DialogDescription>Rename the team member.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-1">
              <Label htmlFor="edit-name">Name *</Label>
              <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} />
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
            <AlertDialogTitle>Delete this member?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. If this member is referenced by appointments, the server may block deletion.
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

