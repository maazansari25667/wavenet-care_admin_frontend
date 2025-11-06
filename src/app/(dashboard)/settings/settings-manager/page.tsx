"use client";
import { SipEndpointsTab } from "@/components/sip-endpoints-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Phone, Network, Settings } from "lucide-react";
import { ExtensionsTab } from "@/components/extensions-tabs";
import DidManageTab from "@/components/didmanage-tab";

export default function SipManagementDashboard() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Network className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-balance">
                SIP Management Dashboard
              </h1>
              <p className="text-muted-foreground text-pretty">
                Manage your SIP endpoints and extensions with enterprise-grade
                controls
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Endpoints
              </CardTitle>
              <Network className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12</div>
              <p className="text-xs text-muted-foreground">
                +2 from last month
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Active Extensions
              </CardTitle>
              <Phone className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">48</div>
              <p className="text-xs text-muted-foreground">
                +5 from last month
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Configuration Status
              </CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Badge variant="default" className="bg-primary">
                  Healthy
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                All systems operational
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="endpoints" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="endpoints" className="flex items-center gap-2">
              <Network className="h-4 w-4" />
              SIP Endpoints
            </TabsTrigger>
            <TabsTrigger value="extensions" className="flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Extensions
            </TabsTrigger>
            <TabsTrigger
              value="didmanagement"
              className="flex items-center gap-2"
            >
              <Phone className="h-4 w-4" />
              DID Management
            </TabsTrigger>
          </TabsList>

          <TabsContent value="endpoints">
            <SipEndpointsTab />
          </TabsContent>

          <TabsContent value="extensions">
            <ExtensionsTab />
          </TabsContent>
          <TabsContent value="didmanagement">
            <DidManageTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
