
"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Plus, Search, Edit, Trash2, Network, Settings } from "lucide-react"

import {
  createSipEndpoint,
  findSipEndpoints,
  updateSipEndpoint,
  removeSipEndpoint,
  type SipEndpointDTO,
} from "@/lib/systemManager.api"
import { SipEndpointDialog } from "./sip-endpoint-dialog"

export function SipEndpointsTab() {
  const [endpoints, setEndpoints] = useState<SipEndpointDTO[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingEndpoint, setEditingEndpoint] = useState<SipEndpointDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async (term?: string) => {
    setLoading(true)
    setError(null)
    try {
      const data = await findSipEndpoints(term)
      setEndpoints(data)
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Failed to load endpoints")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (!searchTerm) return endpoints
    const q = searchTerm.toLowerCase()
    return endpoints.filter(e =>
      e.name.toLowerCase().includes(q) ||
      e.ipHost.includes(searchTerm) ||
      e.sipTech.toLowerCase().includes(q)
    )
  }, [endpoints, searchTerm])

  const onCreate = async (payload: { name: string; ipHost?: string; sipTech?: string }) => {
    await createSipEndpoint(payload)
    await load(searchTerm)
    setDialogOpen(false)
  }

  const onEdit = async (payload: { name?: string; ipHost?: string; sipTech?: string }) => {
    if (!editingEndpoint) return
    await updateSipEndpoint(editingEndpoint.id, payload)
    await load(searchTerm)
    setEditingEndpoint(null)
    setDialogOpen(false)
  }

  const onDelete = async (id: string) => {
    await removeSipEndpoint(id)
    await load(searchTerm)
  }

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search endpoints..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => { setEditingEndpoint(null); setDialogOpen(true) }} className="flex items-center gap-2" disabled={loading}>
          <Plus className="h-4 w-4" />
          Add Endpoint
        </Button>
      </div>

      {error && <div className="text-sm text-red-600">{error}</div>}

      {/* Endpoints Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.map((endpoint) => (
          <Card key={endpoint.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Network className="h-4 w-4 text-primary" />
                    {endpoint.name}
                  </CardTitle>
                  <CardDescription>
                    {endpoint.ipHost} • {endpoint.sipTech}
                  </CardDescription>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => { setEditingEndpoint(endpoint); setDialogOpen(true) }}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(endpoint.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Technology:</span>
                  <Badge variant="secondary">{endpoint.sipTech}</Badge>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Host:</span>
                  <code className="text-xs bg-muted px-2 py-1 rounded font-mono">{endpoint.ipHost}</code>
                </div>
              </div>

              {endpoint.settings?.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Settings className="h-3 w-3" />
                    Settings
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">blastCount:</span>
                      <span className="font-mono">{endpoint.settings[0].blastCount}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">callLimit:</span>
                      <span className="font-mono">{endpoint.settings[0].callLimit}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">introFileUrl:</span>
                      <span className="font-mono">{endpoint.settings[0].introFileUrl ?? "—"}</span>
                    </div>
                  </div>
                </div>
              )}

              {endpoint.DIDNumbers?.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span className="text-muted-foreground">DID Numbers</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {endpoint.DIDNumbers.map((did) => (
                      <Badge key={did.id} variant="outline">
                        {did.didNumber}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t text-xs text-muted-foreground">
                <div>Created: {new Date(endpoint.createdAt).toLocaleDateString()}</div>
                <div>Updated: {new Date(endpoint.updatedAt).toLocaleDateString()}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Network className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">{loading ? "Loading…" : "No endpoints found"}</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm
                ? "No endpoints match your search criteria."
                : "Get started by creating your first SIP endpoint."}
            </p>
            {!searchTerm && (
              <Button onClick={() => { setEditingEndpoint(null); setDialogOpen(true) }} disabled={loading}>
                <Plus className="h-4 w-4 mr-2" />
                Add Endpoint
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <SipEndpointDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        endpoint={editingEndpoint}
        onSave={editingEndpoint ? onEdit : onCreate}
      />
    </div>
  )
}

