"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Settings,
  Phone,
  Upload,
  Activity,
  Save,
  RefreshCw,
} from "lucide-react";
import { AudioUpload } from "@/components/audio-upload";
import { LiveCallMonitor } from "@/components/live-call-monitor";
import { useToast } from "@/hooks/use-toast";
import axiosClient from "@/lib/axiosClient";
import { SelectGroup } from "@radix-ui/react-select";

interface SettingsData {
  sipProvider: string;
  blastCount: number;
  callLimit: number;
  ivrOption: string;
  audioFile: File | null;
  didNumberId: string | null;
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<SettingsData>({
    sipProvider: "",
    blastCount: 100,
    callLimit: 50,
    ivrOption: "",
    audioFile: null,
    didNumberId: null
  });
  const [isLoading, setIsLoading] = useState(false);
  const [sipProviders, setSipProviders] = useState<{}>([]);
  const [ivrOptions, setIvrOptions] = useState<string[]>([]);
  const [isSIPEndpointSelected, setisSIPEndpointSelected] =
    useState<boolean>(false);
  const [didNumbers, setDidNumbers] = useState<string[]>([]);

  // Fetch available options on component mount
  useEffect(() => {
    fetchSipProviders();
    fetchIvrOptions();
    loadSettings();
  }, []);

  const fetchSipProviders = async () => {
    try {
      const { data } = await axiosClient.get("/system-manager/sip-endpoints");
      setSipProviders(data);
    } catch (error) {
      console.error("Failed to fetch SIP providers:", error);
      // fallback values
      setSipProviders(["Twilio", "Vonage", "Bandwidth", "Plivo", "SignalWire"]);
    }
  };

  // Fetch IVR options
  const fetchIvrOptions = async () => {
    try {
      const { data } = await axiosClient.get("/system-manager/extensions");
      setIvrOptions(data);
    } catch (error) {
      console.error("Failed to fetch IVR options:", error);
      // fallback values
      setIvrOptions([
        "Main Menu",
        "Sales Department",
        "Support Queue",
        "Custom Greeting",
        "Voicemail",
      ]);
    }
  };

  // Load existing settings
  const loadSettings = async () => {
    try {
      const { data } = await axiosClient.get("/system-manager/get-settings");
      console.log(data);
      setSettings((prev) => ({ ...prev, ...data }));
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  };
  const getdidnumber = async (sipEndpointID: string) => {
    try {
      const { data } = await axiosClient.get(
        `/system-manager/sip-endpoints/${sipEndpointID}/didNumbers`
      );
      setDidNumbers(data);
      // setSettings((prev) => ({ ...prev, ...data }));
    } catch (error) {
      console.error("Failed to load DID Numbers:", error);
    }
  };
  // Save settings
  const handleSaveSettings = async () => {
    setIsLoading(true);
    try {
      const formData = new FormData()
      formData.append("sipProviderId", settings.sipProvider)
      formData.append("blastCount", settings.blastCount.toString())
      formData.append("callLimit", settings.callLimit.toString())
      formData.append("ivrId", settings.ivrOption)
      if (settings.didNumberId) {
        formData.append("didNumberId", settings.didNumberId) // ✅ now included
      }
      if (settings.audioFile) {
        formData.append("audioFile", settings.audioFile)
      }

      await axiosClient.post("system-manager/save-settings", formData)
      toast({
        title: "Settings saved",
        description: "Your configuration has been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateSetting = (key: keyof SettingsData, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Settings className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">Settings</h1>
          </div>
          <p className="text-muted-foreground text-lg">
            Configure your VoIP system settings and monitor live calls
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Configuration Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* SIP Provider Configuration */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="h-5 w-5" />
                  SIP Provider Configuration
                </CardTitle>
                <CardDescription>
                  Select and configure your SIP provider for call routing
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sip-provider">SIP Provider</Label>
                  <Select
                    value={settings.sipProvider}
                    onValueChange={(value) => {
                      updateSetting("sipProvider", value);
                      setisSIPEndpointSelected(true);
                      getdidnumber(value);
                    }}
                  >
                    <SelectTrigger id="sip-provider">
                      <SelectValue placeholder="Select a SIP provider" />
                    </SelectTrigger>
                    <SelectContent>
                      {sipProviders.map((provider) => (
                        <SelectItem
                          key={provider.id}
                          value={provider ? provider.id : ""}
                        >
                          {provider.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {settings.sipProvider && (
                  <Badge variant="secondary" className="w-fit">
                    Connected to {settings.sipProvider}
                  </Badge>
                )}
                {isSIPEndpointSelected && (
                  <div>
                    <Select
                      onValueChange={(value) => {
                        updateSetting("didNumberId", value);
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a DID Number" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {didNumbers.map((did: any) => (
                            <SelectItem key={did.id} value={did.id}>
                              {did.didNumber}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Call Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Call Settings</CardTitle>
                <CardDescription>
                  Configure blast count and call limits for your campaigns
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="blast-count">Blast Count</Label>
                    <Input
                      id="blast-count"
                      type="number"
                      min="1"
                      max="1000"
                      value={settings.blastCount}
                      onChange={(e) =>
                        updateSetting(
                          "blastCount",
                          Number.parseInt(e.target.value) || 0
                        )
                      }
                      placeholder="Enter blast count"
                    />
                    <p className="text-sm text-muted-foreground">
                      Number of simultaneous calls to initiate
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="call-limit">Call Limit</Label>
                    <Input
                      id="call-limit"
                      type="number"
                      min="1"
                      max="500"
                      value={settings.callLimit}
                      onChange={(e) =>
                        updateSetting(
                          "callLimit",
                          Number.parseInt(e.target.value) || 0
                        )
                      }
                      placeholder="Enter call limit"
                    />
                    <p className="text-sm text-muted-foreground">
                      Maximum concurrent calls allowed
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* IVR Configuration */}
            <Card>
              <CardHeader>
                <CardTitle>IVR Configuration</CardTitle>
                <CardDescription>
                  Select the Interactive Voice Response option for incoming
                  calls
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ivr-option">IVR Option</Label>
                  <Select
                    value={settings.ivrOption}
                    onValueChange={(value) => updateSetting("ivrOption", value)}
                  >
                    <SelectTrigger id="ivr-option">
                      <SelectValue placeholder="Select an IVR option" />
                    </SelectTrigger>
                    <SelectContent>
                      {ivrOptions.map((option) => (
                        <SelectItem
                          key={option.id}
                          value={option ? option.id : ""}
                        >
                          {option.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Audio Upload */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Client Intro Message
                </CardTitle>
                <CardDescription>
                  Upload an audio file for the client introduction message
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AudioUpload
                  onFileSelect={(file) => updateSetting("audioFile", file)}
                  currentFile={settings.audioFile}
                />
              </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex justify-end">
              <Button
                onClick={handleSaveSettings}
                disabled={isLoading}
                size="lg"
                className="min-w-32"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Settings
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Live Call Monitor */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Live Call Monitor
                </CardTitle>
                <CardDescription>
                  Real-time monitoring of active calls
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LiveCallMonitor />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
