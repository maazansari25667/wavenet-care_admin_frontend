
"use client";

import { useState, useEffect } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Plus, X, Settings } from "lucide-react";
import axiosClient from "@/lib/axiosClient";

interface Setting {
  key: string;
  value: string;
}

interface DID {
  id: string;
  didNumber: string;
}

interface SipEndpoint {
  id?: string;
  name: string;
  ipHost: string;
  sipTech: string;
  settings: Setting[];
  DIDNumbers?: DID[];
}

interface SipEndpointDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  endpoint?: SipEndpoint | null;
  onSaved?: () => void;
}

export function SipEndpointDialog({
  open,
  onOpenChange,
  endpoint,
  onSaved = () => { },
}: SipEndpointDialogProps) {
  const [formData, setFormData] = useState<Omit<SipEndpoint, "id">>({
    name: "",
    ipHost: "0.0.0.0",
    sipTech: "pjsip",
    settings: [],
  });
  const [availableDids, setAvailableDids] = useState<DID[]>([]);
  const [selectedDidIds, setSelectedDidIds] = useState<string[]>([]);
  const [newSetting, setNewSetting] = useState({ key: "", value: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load endpoint data if editing
    if (endpoint) {
      setFormData({
        name: endpoint.name,
        ipHost: endpoint.ipHost,
        sipTech: endpoint.sipTech,
        settings: [...endpoint.settings],
      });
      setSelectedDidIds(endpoint.DIDNumbers?.map((d) => d.id) ?? []);
    } else {
      setFormData({
        name: "",
        ipHost: "0.0.0.0",
        sipTech: "pjsip",
        settings: [],
      });
      setSelectedDidIds([]);
    }
    setErrors({});
  }, [endpoint, open]);

  useEffect(() => {
    // Load all available DIDs
    const fetchDids = async () => {
      try {
        const { data } = await axiosClient.get<DID[]>(
          "/system-manager/did-number"
        );
        setAvailableDids(data);
      } catch (err) {
        console.error("Failed to fetch DIDs", err);
      }
    };
    if (open) fetchDids();
  }, [open]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.ipHost.trim()) newErrors.ipHost = "IP Host is required";
    if (!formData.sipTech) newErrors.sipTech = "SIP Technology is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const payload = {
        ...formData,
        didIds: selectedDidIds,
      };

      if (endpoint?.id) {
        await axiosClient.patch(
          `/system-manager/sip-endpoints/${endpoint.id}`,
          payload
        );
      } else {
        await axiosClient.post("/system-manager/sip-endpoint", payload);
      }

      onSaved();
      onOpenChange(false);
    } catch (err) {
      console.error("Save endpoint failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const addSetting = () => {
    if (newSetting.key.trim() && newSetting.value.trim()) {
      setFormData({
        ...formData,
        settings: [...formData.settings, { ...newSetting }],
      });
      setNewSetting({ key: "", value: "" });
    }
  };

  const removeSetting = (index: number) => {
    setFormData({
      ...formData,
      settings: formData.settings.filter((_, i) => i !== index),
    });
  };

  const updateSetting = (
    index: number,
    field: "key" | "value",
    value: string
  ) => {
    const updatedSettings = [...formData.settings];
    updatedSettings[index][field] = value;
    setFormData({ ...formData, settings: updatedSettings });
  };

  const toggleDid = (id: string) => {
    setSelectedDidIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {endpoint ? "Edit SIP Endpoint" : "Create SIP Endpoint"}
          </DialogTitle>
          <DialogDescription>
            {endpoint
              ? "Update the SIP endpoint configuration and settings."
              : "Configure a new SIP endpoint with the required settings."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g., Main Office Gateway"
                className={errors.name ? "border-destructive" : ""}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ipHost">IP Host *</Label>
              <Input
                id="ipHost"
                value={formData.ipHost}
                onChange={(e) =>
                  setFormData({ ...formData, ipHost: e.target.value })
                }
                placeholder="192.168.1.100"
                className={errors.ipHost ? "border-destructive" : ""}
              />
              {errors.ipHost && (
                <p className="text-sm text-destructive">{errors.ipHost}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sipTech">SIP Technology *</Label>
            <Select
              value={formData.sipTech}
              onValueChange={(value) =>
                setFormData({ ...formData, sipTech: value })
              }
            >
              <SelectTrigger
                className={errors.sipTech ? "border-destructive" : ""}
              >
                <SelectValue placeholder="Select SIP technology" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pjsip">PJSIP</SelectItem>
                <SelectItem value="chan_sip">Chan SIP</SelectItem>
                <SelectItem value="chan_pjsip">Chan PJSIP</SelectItem>
              </SelectContent>
            </Select>
            {errors.sipTech && (
              <p className="text-sm text-destructive">{errors.sipTech}</p>
            )}
          </div>

          {/* DID Assignment */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Assign DID Numbers</CardTitle>
            </CardHeader>
            <CardContent>
              {availableDids.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No DID numbers available
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {availableDids.map((did) => (
                    <label
                      key={did.id}
                      className="flex items-center gap-2 p-2 border rounded"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDidIds.includes(did.id)}
                        onChange={() => toggleDid(did.id)}
                      />
                      {did.didNumber}
                    </label>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Settings Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.settings.length > 0 && (
                <div className="space-y-2">
                  {formData.settings.map((setting, index) => (
                    <div
                      key={index}
                      className="flex gap-2 items-center p-3 bg-muted/50 rounded-lg"
                    >
                      <Input
                        value={setting.key}
                        onChange={(e) =>
                          updateSetting(index, "key", e.target.value)
                        }
                        placeholder="Setting key"
                        className="flex-1"
                      />
                      <Input
                        value={setting.value}
                        onChange={(e) =>
                          updateSetting(index, "value", e.target.value)
                        }
                        placeholder="Setting value"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSetting(index)}
                        className="text-destructive hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add New Setting */}
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <Label htmlFor="settingKey" className="text-sm">
                    Key
                  </Label>
                  <Input
                    id="settingKey"
                    value={newSetting.key}
                    onChange={(e) =>
                      setNewSetting({ ...newSetting, key: e.target.value })
                    }
                    placeholder="e.g., port"
                  />
                </div>
                <div className="flex-1">
                  <Label htmlFor="settingValue" className="text-sm">
                    Value
                  </Label>
                  <Input
                    id="settingValue"
                    value={newSetting.value}
                    onChange={(e) =>
                      setNewSetting({ ...newSetting, value: e.target.value })
                    }
                    placeholder="e.g., 5060"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={addSetting}
                  disabled={!newSetting.key.trim() || !newSetting.value.trim()}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {formData.settings.length === 0 && (
                <div className="text-center py-6 text-muted-foreground">
                  <Settings className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No settings configured yet</p>
                  <p className="text-sm">
                    Add settings like port, transport, context, etc.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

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
              {loading
                ? "Saving..."
                : endpoint
                  ? "Update Endpoint"
                  : "Create Endpoint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

