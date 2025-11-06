"use client"
import type React from "react"
import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import * as XLSX from "xlsx"
import axiosClient from "@/lib/axiosClient"

type BulkLead = {
  email: string
  phone: string
  companyName: string
  employeeCount?: string
  companyCount?: string
  services: string // comma-separated service names
  isContacted?: boolean
  contactStatus?: string
  description?: string
  address?: string
}

type ValidationError = {
  row: number
  field: string
  message: string
}

interface BulkLeadsUploadModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function BulkLeadsUploadModal({ isOpen, onClose, onSuccess }: BulkLeadsUploadModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [leads, setLeads] = useState<BulkLead[]>([])
  const [errors, setErrors] = useState<ValidationError[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [step, setStep] = useState<"upload" | "preview" | "uploading" | "complete">("upload")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const resetModal = () => {
    setFile(null)
    setLeads([])
    setErrors([])
    setUploading(false)
    setUploadProgress(0)
    setStep("upload")
  }

  const handleClose = () => {
    resetModal()
    onClose()
  }

  // Generate and download template file
  const downloadTemplate = () => {
    const templateData = [
      {
        email: "john.doe@example.com",
        phone: "+1-555-0123",
        companyName: "Acme Corporation",
        employeeCount: "50",
        companyCount: "1",
        services: "Web Development, SEO, Marketing",
        isContacted: false,
        contactStatus: "New",
        description: "Potential client interested in web services",
        address: "123 Business St, City, State 12345",
      },
      {
        email: "jane.smith@techcorp.com",
        phone: "+1-555-0456",
        companyName: "TechCorp Solutions",
        employeeCount: "200",
        companyCount: "3",
        services: "Cloud Services, Consulting",
        isContacted: true,
        contactStatus: "Contacted",
        description: "Enterprise client looking for cloud migration",
        address: "456 Tech Ave, Innovation City, TC 67890",
      },
    ]

    const ws = XLSX.utils.json_to_sheet(templateData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Leads Template")

    // Set column widths
    ws["!cols"] = [
      { width: 25 }, // email
      { width: 15 }, // phone
      { width: 20 }, // companyName
      { width: 12 }, // employeeCount
      { width: 12 }, // companyCount
      { width: 30 }, // services
      { width: 12 }, // isContacted
      { width: 15 }, // contactStatus
      { width: 40 }, // description
      { width: 30 }, // address
    ]

    XLSX.writeFile(wb, "leads_template.xlsx")
    toast({ title: "Template downloaded", description: "Check your downloads folder for leads_template.xlsx" })
  }

  // Validate lead data
  const validateLead = (lead: any, rowIndex: number): ValidationError[] => {
    const errors: ValidationError[] = []

    if (!lead.email || typeof lead.email !== "string" || !lead.email.includes("@")) {
      errors.push({ row: rowIndex + 1, field: "email", message: "Valid email is required" })
    }

    if (!lead.phone) {
      errors.push({ row: rowIndex + 1, field: "phone", message: "Valid phone number is required" })
    }

    if (!lead.companyName || typeof lead.companyName !== "string" || lead.companyName.trim().length === 0) {
      errors.push({ row: rowIndex + 1, field: "companyName", message: "Company name is required" })
    }

    if (!lead.services || typeof lead.services !== "string" || lead.services.trim().length === 0) {
      errors.push({ row: rowIndex + 1, field: "services", message: "At least one service is required" })
    }

    return errors
  }

  // Parse uploaded file
  const parseFile = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer()
      let workbook: XLSX.WorkBook

      if (file.name.endsWith(".csv")) {
        const text = new TextDecoder().decode(buffer)
        workbook = XLSX.read(text, { type: "string" })
      } else {
        workbook = XLSX.read(buffer, { type: "array" })
      }

      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]
      const jsonData = XLSX.utils.sheet_to_json(worksheet)

      if (jsonData.length === 0) {
        throw new Error("File is empty or has no valid data")
      }

      if (jsonData.length > 1000) {
        throw new Error("File contains more than 1,000 rows. Please split into smaller files.")
      }

      // Validate and process leads
      const processedLeads: BulkLead[] = []
      const allErrors: ValidationError[] = []

      jsonData.forEach((row: any, index) => {
        const leadErrors = validateLead(row, index)
        allErrors.push(...leadErrors)

        // Convert row to BulkLead format
        const lead: BulkLead = {
          email: String(row.email || "").trim(),
          phone: String(row.phone || "").trim(),
          companyName: String(row.companyName || "").trim(),
          employeeCount: row.employeeCount ? String(row.employeeCount).trim() : undefined,
          companyCount: row.companyCount ? String(row.companyCount).trim() : undefined,
          services: String(row.services || "").trim(),
          isContacted: Boolean(row.isContacted),
          contactStatus: row.contactStatus ? String(row.contactStatus).trim() : undefined,
          description: row.description ? String(row.description).trim() : undefined,
          address: row.address ? String(row.address).trim() : undefined,
        }

        processedLeads.push(lead)
      })

      setLeads(processedLeads)
      setErrors(allErrors)
      setStep("preview")

      if (allErrors.length > 0) {
        toast({
          variant: "destructive",
          title: `Found ${allErrors.length} validation errors`,
          description: "Please review the errors below before proceeding",
        })
      } else {
        toast({
          title: `Successfully parsed ${processedLeads.length} leads`,
          description: "Review the data and click upload to proceed",
        })
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to parse file",
        description: error.message || "Please check your file format and try again",
      })
    }
  }

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return

    const validTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
      "application/vnd.ms-excel", // .xls
      "text/csv", // .csv
    ]

    if (!validTypes.includes(selectedFile.type) && !selectedFile.name.match(/\.(xlsx|xls|csv)$/i)) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: "Please upload a .xlsx, .xls, or .csv file",
      })
      return
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      // 10MB limit
      toast({
        variant: "destructive",
        title: "File too large",
        description: "Please upload a file smaller than 10MB",
      })
      return
    }

    setFile(selectedFile)
    parseFile(selectedFile)
  }

  // Upload leads to API
  const handleUpload = async () => {
    if (leads.length === 0 || errors.length > 0) return

    setUploading(true)
    setStep("uploading")
    setUploadProgress(0)

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90))
      }, 200)

      // Convert leads to API format
      const apiLeads = leads.map((lead) => ({
        email: lead.email,
        phone: lead.phone,
        companyName: lead.companyName,
        employeeCount: lead.employeeCount || undefined,
        companyCount: lead.companyCount || undefined,
        serviceIds: lead.services
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean), // In real app, map service names to IDs
        isContacted: lead.isContacted || false,
        contactStatus: lead.contactStatus || undefined,
        description: lead.description || undefined,
        address: lead.address || undefined,
      }))

      // Make API call (replace with actual API endpoint)

      const response = await axiosClient.post(
        "/customer-crm/leads/bulk",
        { leads: apiLeads },
        {
          onUploadProgress: (progressEvent) => {
            const percent = Math.round(
              (progressEvent.loaded * 100) / (progressEvent.total ?? 1)
            );
            setUploadProgress(percent);
          },
        }
      );
      setStep("complete")
      toast({
        title: "Upload successful!",
        description: `Successfully uploaded ${leads.length} leads to your CRM`,
      })

      // Call success callback after a short delay
      setTimeout(() => {
        onSuccess()
        handleClose()
      }, 2000)
    } catch (error: any) {
      setUploading(false)
      setStep("preview")
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: error.message || "Please try again",
      })
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Bulk Upload Leads
          </DialogTitle>
          <DialogDescription>Upload up to 1,000 leads from Excel (.xlsx, .xls) or CSV files</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {step === "upload" && (
            <div className="space-y-4">
              {/* Template Download */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4" />
                    Download Template
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Get a sample file with the correct format and required columns
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button variant="outline" size="sm" onClick={downloadTemplate} className="w-full bg-transparent">
                    <Download className="h-4 w-4 mr-2" />
                    Download Excel Template
                  </Button>
                </CardContent>
              </Card>

              {/* File Upload */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Upload File</CardTitle>
                  <CardDescription className="text-xs">
                    Select your Excel or CSV file containing lead data
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <Input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleFileSelect}
                      className="cursor-pointer"
                    />
                    <div className="text-xs text-muted-foreground">
                      Supported formats: .xlsx, .xls, .csv • Max size: 10MB • Max rows: 1,000
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Required Fields Info */}
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  <strong>Required columns:</strong> email, phone, companyName, services
                  <br />
                  <strong>Optional columns:</strong> employeeCount, companyCount, isContacted, contactStatus,
                  description, address
                </AlertDescription>
              </Alert>
            </div>
          )}

          {step === "preview" && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Badge variant="secondary">{leads.length} leads parsed</Badge>
                  {errors.length > 0 ? (
                    <Badge variant="destructive">{errors.length} errors</Badge>
                  ) : (
                    <Badge variant="default" className="bg-green-500">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Ready to upload
                    </Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setStep("upload")}>
                    Back
                  </Button>
                  <Button onClick={handleUpload} disabled={errors.length > 0} className="bg-blue-600 hover:bg-blue-700">
                    Upload {leads.length} Leads
                  </Button>
                </div>
              </div>

              {/* Errors */}
              {errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="font-medium mb-2">Please fix the following errors:</div>
                    <ScrollArea className="h-24">
                      <div className="space-y-1 text-xs">
                        {errors.slice(0, 10).map((error, index) => (
                          <div key={index}>
                            Row {error.row}, {error.field}: {error.message}
                          </div>
                        ))}
                        {errors.length > 10 && (
                          <div className="text-muted-foreground">... and {errors.length - 10} more errors</div>
                        )}
                      </div>
                    </ScrollArea>
                  </AlertDescription>
                </Alert>
              )}

              {/* Preview Table */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Data Preview</CardTitle>
                  <CardDescription className="text-xs">Review your lead data before uploading</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <ScrollArea className="h-64 w-full">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[200px]">Email</TableHead>
                          <TableHead className="w-[120px]">Phone</TableHead>
                          <TableHead className="w-[150px]">Company</TableHead>
                          <TableHead className="w-[200px]">Services</TableHead>
                          <TableHead className="w-[100px]">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {leads.slice(0, 50).map((lead, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-mono text-xs">{lead.email}</TableCell>
                            <TableCell className="text-xs">{lead.phone}</TableCell>
                            <TableCell className="text-xs">{lead.companyName}</TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {lead.services
                                  .split(",")
                                  .slice(0, 2)
                                  .map((service, i) => (
                                    <Badge key={i} variant="outline" className="text-xs">
                                      {service.trim()}
                                    </Badge>
                                  ))}
                                {lead.services.split(",").length > 2 && (
                                  <Badge variant="secondary" className="text-xs">
                                    +{lead.services.split(",").length - 2}
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={lead.isContacted ? "default" : "secondary"} className="text-xs">
                                {lead.isContacted ? "Contacted" : "New"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {leads.length > 50 && (
                      <div className="text-center text-xs text-muted-foreground mt-2">
                        Showing first 50 of {leads.length} leads
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          )}

          {step === "uploading" && (
            <div className="space-y-6 text-center py-8">
              <div className="flex justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium mb-2">Uploading leads...</h3>
                <p className="text-sm text-muted-foreground mb-4">Processing {leads.length} leads</p>
                <Progress value={uploadProgress} className="w-full max-w-md mx-auto" />
                <p className="text-xs text-muted-foreground mt-2">{uploadProgress}% complete</p>
              </div>
            </div>
          )}

          {step === "complete" && (
            <div className="space-y-6 text-center py-8">
              <div className="flex justify-center">
                <CheckCircle2 className="h-12 w-12 text-green-500" />
              </div>
              <div>
                <h3 className="font-medium text-green-700 mb-2">Upload Complete!</h3>
                <p className="text-sm text-muted-foreground">Successfully uploaded {leads.length} leads to your CRM</p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

