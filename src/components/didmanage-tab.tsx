
"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "./ui/button";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Input } from "./ui/input";
import { DIDDialog } from "./did-dialog";
import axiosClient from "@/lib/axiosClient";

interface DID {
  id: string;
  didNumber: string;
  createdAt: string;
  sIPEndpoints?: {
    id: string;
    name: string;
  } | null;
}

export default function DidManageTab() {
  const [isOpen, setIsOpen] = useState(false);
  const [dids, setDids] = useState<DID[]>([]);
  const [selectedDid, setSelectedDid] = useState<DID | null>(null);
  const [search, setSearch] = useState("");

  const fetchDids = async () => {
    try {
      const { data } = await axiosClient.get<DID[]>("/system-manager/did-number");
      console.log(data)
      setDids(data);
    } catch (err) {
      console.error("Failed to fetch DID numbers", err);
    }
  };

  useEffect(() => {
    fetchDids();
  }, []);

  const handleCreate = () => {
    setSelectedDid(null);
    setIsOpen(true);
  };

  const handleEdit = (did: DID) => {
    setSelectedDid(did);
    setIsOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this DID?")) return;

    try {
      await axiosClient.delete(`/system-manager/did-number/${id}`);
      fetchDids();
    } catch (err) {
      console.error("Delete error", err);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Input
          placeholder="Search DID Number"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" /> Create DID Number
        </Button>
      </div>

      {/* DID Dialog */}
      <DIDDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        did={selectedDid}
        onSaved={fetchDids}
      />

      <Table>
        <TableCaption>A list of your DID numbers.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>DID Number</TableHead>
            <TableHead>Endpoint Name</TableHead>
            <TableHead className="text-right">Created At</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dids
            .filter((d) =>
              d.didNumber.toLowerCase().includes(search.toLowerCase())
            )
            .map((did) => (
              <TableRow key={did.id}>
                <TableCell className="font-medium">{did.id}</TableCell>
                <TableCell>{did.didNumber}</TableCell>
                <TableCell>{did.sIPEndpoints?.name ?? "-"}</TableCell>
                <TableCell className="text-right">
                  {new Date(did.createdAt).toLocaleString()}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(did)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(did.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={5}>Total DIDs: {dids.length}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

