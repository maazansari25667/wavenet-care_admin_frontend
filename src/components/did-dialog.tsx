
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axiosClient from "@/lib/axiosClient";

interface DID {
  id?: string;
  didNumber: string;
}

interface DIDDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  did?: DID | null;
  onSaved: () => void; // callback after successful create/update
}

export function DIDDialog({
  open,
  onOpenChange,
  did,
  onSaved,
}: DIDDialogProps) {
  const [didNumber, setDidNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDidNumber(did?.didNumber ?? "");
    setError(null);
  }, [did, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!didNumber.trim()) {
      setError("DID Number is required!");
      return;
    }

    setLoading(true);
    try {
      if (did?.id) {
        // update
        await axiosClient.patch(`/system-manager/did-number/${did.id}`, {
          didNumber,
        });
      } else {
        // create
        await axiosClient.post("/system-manager/did-number", { didNumber });
      }

      onSaved();
      onOpenChange(false);
    } catch (err: any) {
      console.error("Save DID error:", err);
      setError(err.response?.data?.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {did ? "Edit DID Number" : "Create DID Number"}
          </DialogTitle>
          <DialogDescription>
            {did
              ? "Update the DID Number."
              : "Create a new DID with a Number."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="didNumber">DID Number *</Label>
            <Input
              id="didNumber"
              value={didNumber}
              onChange={(e) => setDidNumber(e.target.value)}
              placeholder="e.g., +1234567890"
              className={error ? "border-destructive" : ""}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : did ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

