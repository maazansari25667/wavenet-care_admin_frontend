
"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Plus, Search, Edit, Trash2, Phone, Settings } from "lucide-react"

import {
  createExtension,
  findExtensions,
  removeExtension,
  updateExtension,
  type ExtensionDTO,
  type SettingDTO,
} from "@/lib/systemManager.api"
import { ExtensionDialog } from "./extension-dialog"

// Map typed Settings -> display-friendly key/value pairs
function toDisplaySettings(settings: SettingDTO[] | undefined) {
  if (!settings || settings.length === 0) return []
  const s = settings[0] // show the first row for preview; adjust if you expect many
  const pairs: { key: string; value: string }[] = []
  if (s.blastCount !== undefined) pairs.push({ key: "blastCount", value: String(s.blastCount) })
  if (s.callLimit !== undefined) pairs.push({ key: "callLimit", value: String(s.callLimit) })
  if (s.introFileUrl) pairs.push({ key: "introFileUrl", value: s.introFileUrl })
  if (s.ivrId) pairs.push({ key: "ivr", value: s.ivrId })
  return pairs
}

export function ExtensionsTab() {
  const [extensions, setExtensions] = useState<ExtensionDTO[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingExtension, setEditingExtension] = useState<ExtensionDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async (term?: string) => {
    setLoading(true)
    setError(null)
    try {
      const data = await findExtensions(term)
      setExtensions(data)
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Failed to load extensions")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filteredExtensions = useMemo(() => {
    if (!searchTerm) return extensions
    const q = searchTerm.toLowerCase()
    return extensions.filter((ext) => {
      const matchesName = ext.name.toLowerCase().includes(q)
      const kv = toDisplaySettings(ext.settings)
      const matchesSettings = kv.some(kv => `${kv.key}:${kv.value}`.toLowerCase().includes(q))
      return matchesName || matchesSettings
    })
  }, [extensions, searchTerm])

  const handleCreateExtension = async (extensionData: { name: string }) => {
    await createExtension(extensionData)
    await load(searchTerm)
    setDialogOpen(false)
  }

  const handleEditExtension = async (extensionData: { name?: string }) => {
    if (!editingExtension) return
    await updateExtension(editingExtension.id, extensionData)
    await load(searchTerm)
    setEditingExtension(null)
    setDialogOpen(false)
  }

  const handleDeleteExtension = async (id: string) => {
    await removeExtension(id)
    await load(searchTerm)
  }

  // For subtitle “Extension xxx” — if you later add a real extension number in Settings, map it here:
  const getExtensionNumber = (ext: ExtensionDTO) => {
    const kv = toDisplaySettings(ext.settings)
    const found = kv.find((s) => s.key.toLowerCase() === "extension")
    return found ? found.value : "—"
  }

  // Your old badge used “context” which isn’t in typed Settings.
  // We’ll infer a soft context: ivr presence → "ivr", else "default".
  const getContextBadgeVariant = (ext: ExtensionDTO) => {
    const hasIvr = ext.settings?.[0]?.ivrId
    return hasIvr ? "secondary" : "default"
  }
  const getContextLabel = (ext: ExtensionDTO) => (ext.settings?.[0]?.ivrId ? "ivr" : "default")

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search extensions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => { setEditingExtension(null); setDialogOpen(true) }} className="flex items-center gap-2" disabled={loading}>
          <Plus className="h-4 w-4" />
          Add Extension
        </Button>
      </div>

      {error && <div className="text-sm text-red-600">{error}</div>}

      {/* Extensions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredExtensions.map((extension) => {
          const kv = toDisplaySettings(extension.settings)
          const extensionNumber = getExtensionNumber(extension)

          return (
            <Card key={extension.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Phone className="h-4 w-4 text-primary" />
                      {extension.name}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <span>Extension {extensionNumber}</span>
                      <Badge variant={getContextBadgeVariant(extension)} className="text-xs">
                        {getContextLabel(extension)}
                      </Badge>
                    </CardDescription>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => { setEditingExtension(extension); setDialogOpen(true) }}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteExtension(extension.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {kv.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Settings className="h-3 w-3" />
                      Configuration
                    </div>
                    <div className="space-y-1">
                      {kv.slice(0, 4).map((setting, index) => (
                        <div key={index} className="flex justify-between text-xs">
                          <span className="text-muted-foreground capitalize">{setting.key}:</span>
                          <span className="font-mono">
                            {setting.key === "secret" ? "••••••••" : setting.value}
                          </span>
                        </div>
                      ))}
                      {kv.length > 4 && (
                        <div className="text-xs text-muted-foreground">
                          +{kv.length - 4} more settings
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t text-xs text-muted-foreground">
                  <div>Created: {new Date(extension.createdAt).toLocaleDateString()}</div>
                  <div>Updated: {new Date(extension.updatedAt).toLocaleDateString()}</div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {filteredExtensions.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Phone className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">{loading ? "Loading…" : "No extensions found"}</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm
                ? "No extensions match your search criteria."
                : "Get started by creating your first extension."}
            </p>
            {!searchTerm && (
              <Button onClick={() => { setEditingExtension(null); setDialogOpen(true) }} disabled={loading}>
                <Plus className="h-4 w-4 mr-2" />
                Add Extension
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <ExtensionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        extension={editingExtension}
        onSave={editingExtension ? handleEditExtension : handleCreateExtension}
      />
    </div>
  )
}

