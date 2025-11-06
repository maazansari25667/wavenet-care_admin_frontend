"use client"

import type React from "react"
import { useState, useRef, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "sonner"
import { Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle, X, Loader2 } from "lucide-react"
import * as XLSX from "xlsx"

// Types matching the CRMLeads model
export type BulkLeadData = {
  email: string
  phone: string
  companyName: string
  employeeCount?: string
  companyCount?: string
  services: string[] // Array of service names or IDs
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

type UploadResult = {
  success: boolean
  processed: number
  errors: Array<{ row: number; message: string }>
}

export default function BulkLeadsUpload() {
  const [file, setFile] = useState<File | null>(null)
  const [leads, setLeads] = useState<BulkLeadData[]>([])
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Sample template data for download
  const sampleData = [
    {
      email: "john.doe@acme.com",
      phone: "+1-555-0123",
      companyName: "Acme Corporation",
      employeeCount: "50",
      companyCount: "1",
      services: "Web Development,SEO",
      isContacted: "false",
      contactStatus: "New",
      description: "Potential client for web services",
      address: "123 Business St, City, State 12345",
    },
    {
      email: "jane.smith@techcorp.com",
      phone: "+1-555-0456",
      companyName: "TechCorp Solutions",
      employeeCount: "25",
      companyCount: "2",
      services: "Digital Marketing,Consulting",
      isContacted: "true",
      contactStatus: "Contacted",
      description: "Interested in digital marketing services",
      address: "456 Tech Ave, Innovation City, State 67890",
    },
  ]

  // Download sample template
  const downloadTemplate = useCallback(() => {
    const ws = XLSX.utils.json_to_sheet(sampleData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Leads Template")

    // Set column widths
    const colWidths = [
      { wch: 25 }, // email
      { wch: 15 }, // phone
      { wch: 20 }, // companyName
      { wch: 12 }, // employeeCount
      { wch: 12 }, // companyCount
      { wch: 30 }, // services
      { wch: 12 }, // isContacted
      { wch: 15 }, // contactStatus
      { wch: 40 }, // description
      { wch: 35 }, // address
    ]
    ws["!cols"] = colWidths

    XLSX.writeFile(wb, "leads-template.xlsx")
    toast({ title: "Template downloaded", description: "Use this template to format your lead data correctly." })
  }, [])

  // Validate lead data
  const validateLeads = useCallback((data: any[]): { validLeads: BulkLeadData[]; errors: ValidationError[] } => {
    const validLeads: BulkLeadData[] = []
    const errors: ValidationError[] = []

    data.forEach((row, index) => {
      const rowNum = index + 2 // +2 because Excel rows start at 1 and we have a header

      // Required field validation
      if (!row.email || typeof row.email !== "string" || !row.email.includes("@")) {
        errors.push({ row: rowNum, field: "email", message: "Valid email is required" })
      }
      if (!row.phone || typeof row.phone !== "string") {
        errors.push({ row: rowNum, field: "phone", message: "Phone number is required" })
      }
      if (!row.companyName || typeof row.companyName !== "string") {
        errors.push({ row: rowNum, field: "companyName", message: "Company name is required" })
      }

      // Services validation - must have at least one service
      let services: string[] = []
      if (row.services) {
        if (typeof row.services === "string") {
          services = row.services
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        } else if (Array.isArray(row.services)) {
          services = row.services.filter(Boolean)
        }
      }
      if (services.length === 0) {
        errors.push({ row: rowNum, field: "services", message: "At least one service is required" })
      }

      // If no critical errors for this row, add to valid leads
      const rowErrors = errors.filter((e) => e.row === rowNum)
      if (rowErrors.length === 0) {
        validLeads.push({
          email: row.email.trim(),
          phone: row.phone.trim(),
          companyName: row.companyName.trim(),
          employeeCount: row.employeeCount ? String(row.employeeCount).trim() : undefined,
          companyCount: row.companyCount ? String(row.companyCount).trim() : undefined,
          services,
          isContacted: row.isContacted === "true" || row.isContacted === true,
          contactStatus: row.contactStatus ? String(row.contactStatus).trim() : undefined,
          description: row.description ? String(row.description).trim() : undefined,
          address: row.address ? String(row.address).trim() : undefined,
        })
      }
    })

    return { validLeads, errors }
  }, [])

  // Handle file selection and parsing
  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = event.target.files?.[0]
      if (!selectedFile) return

      // Validate file type
      const validTypes = [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
        "application/vnd.ms-excel", // .xls
        "text/csv", // .csv
      ]

      if (!validTypes.includes(selectedFile.type) && !selectedFile.name.match(/\.(xlsx|xls|csv)$/i)) {
        toast({
          variant: "destructive",
          title: "Invalid file type",
          description: "Please upload a .xlsx, .xls, or .csv file.",
        })
        return
      }

      // Validate file size (10MB limit)
      if (selectedFile.size > 10 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please upload a file smaller than 10MB.",
        })
        return
      }

      setFile(selectedFile)
      setUploadResult(null)

      try {
        const arrayBuffer = await selectedFile.arrayBuffer()
        let data: any[] = []

        if (selectedFile.name.endsWith(".csv")) {
          // Parse CSV
          const text = new TextDecoder().decode(arrayBuffer)
          const workbook = XLSX.read(text, { type: "string" })
          const worksheet = workbook.Sheets[workbook.SheetNames[0]]
          data = XLSX.utils.sheet_to_json(worksheet)
        } else {
          // Parse Excel
          const workbook = XLSX.read(arrayBuffer)
          const worksheet = workbook.Sheets[workbook.SheetNames[0]]
          data = XLSX.utils.sheet_to_json(worksheet)
        }

        // Validate row count
        if (data.length === 0) {
          toast({
            variant: "destructive",
            title: "Empty file",
            description: "The uploaded file contains no data rows.",
          })
          return
        }

        if (data.length > 1000) {
          toast({
            variant: "destructive",
            title: "Too many rows",
            description: `File contains ${data.length} rows. Maximum allowed is 1,000.`,
          })
          return
        }

        // Validate and process data
        const { validLeads, errors } = validateLeads(data)
        setLeads(validLeads)
        setValidationErrors(errors)

        toast({
          title: "File processed",
          description: `Found ${validLeads.length} valid leads${errors.length > 0 ? ` with ${errors.length} errors` : ""}.`,
        })
      } catch (error) {
        console.error("File parsing error:", error)
        toast({
          variant: "destructive",
          title: "File parsing failed",
          description: "Unable to read the uploaded file. Please check the format.",
        })
      }
    },
    [validateLeads],
  )

  // Handle bulk upload
  const handleBulkUpload = useCallback(async () => {
    if (leads.length === 0) {
      toast({
        variant: "destructive",
        title: "No valid leads",
        description: "Please upload a file with valid lead data.",
      })
      return
    }

    setUploading(true)
    setUploadProgress(0)

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90))
      }, 200)

      const response = await fetch("/api/customer-crm/leads/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ leads }),
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`)
      }

      const result = await response.json()
      setUploadResult({
        success: true,
        processed: result.processed || leads.length,
        errors: result.errors || [],
      })

      toast({
        title: "Upload successful",
        description: `Successfully uploaded ${result.processed || leads.length} leads.`,
      })

      // Reset form
      setFile(null)
      setLeads([])
      setValidationErrors([])
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    } catch (error: any) {
      console.error("Upload error:", error)
      setUploadResult({
        success: false,
        processed: 0,
        errors: [{ row: 0, message: error.message || "Upload failed" }],
      })
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: error.message || "An error occurred during upload.",
      })
    } finally {
      setUploading(false)
      setTimeout(() => setUploadProgress(0), 2000)
    }
  }, [leads])

  // Clear current data
  const clearData = useCallback(() => {
    setFile(null)
    setLeads([])
    setValidationErrors([])
    setUploadResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [])

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Bulk Lead Upload</h1>
        <p className="text-muted-foreground">Upload up to 1,000 leads at once using Excel (.xlsx) or CSV files.</p>
      </div>

      {/* Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Lead Data
          </CardTitle>
          <CardDescription>
            Select a .xlsx or .csv file containing your lead data. Make sure to follow the required format.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Template Download */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-8 w-8 text-green-600" />
              <div>
                <h3 className="font-medium">Download Template</h3>
                <p className="text-sm text-muted-foreground">
                  Get the Excel template with sample data and correct formatting
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="mr-2 h-4 w-4" />
              Download Template
            </Button>
          </div>

          <Separator />

          {/* File Upload */}
          <div className="space-y-2">
            <Label htmlFor="file-upload">Select File</Label>
            <Input
              id="file-upload"
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              disabled={uploading}
            />
            <p className="text-xs text-muted-foreground">
              Supported formats: .xlsx, .xls, .csv (max 10MB, up to 1,000 rows)
            </p>
          </div>

          {/* File Info */}
          {file && (
            <Alert>
              <FileSpreadsheet className="h-4 w-4" />
              <AlertDescription>
                <strong>{file.name}</strong> ({(file.size / 1024).toFixed(1)} KB) -{leads.length} valid leads found
                {validationErrors.length > 0 && (
                  <span className="text-destructive"> with {validationErrors.length} errors</span>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Upload Progress */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Uploading leads...</span>
                <span>{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button onClick={handleBulkUpload} disabled={leads.length === 0 || uploading} className="flex-1">
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload {leads.length} Leads
                </>
              )}
            </Button>
            {(file || leads.length > 0) && (
              <Button variant="outline" onClick={clearData} disabled={uploading}>
                <X className="mr-2 h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Validation Errors ({validationErrors.length})
            </CardTitle>
            <CardDescription>Fix these errors in your file before uploading</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Row</TableHead>
                    <TableHead>Field</TableHead>
                    <TableHead>Error</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {validationErrors.map((error, index) => (
                    <TableRow key={index}>
                      <TableCell>{error.row}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{error.field}</Badge>
                      </TableCell>
                      <TableCell className="text-destructive">{error.message}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Upload Result */}
      {uploadResult && (
        <Card>
          <CardHeader>
            <CardTitle
              className={`flex items-center gap-2 ${uploadResult.success ? "text-green-600" : "text-destructive"}`}
            >
              {uploadResult.success ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
              Upload {uploadResult.success ? "Successful" : "Failed"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {uploadResult.success ? (
              <p className="text-green-600">
                Successfully processed {uploadResult.processed} leads.
                {uploadResult.errors.length > 0 && (
                  <span className="text-muted-foreground">
                    {" "}
                    ({uploadResult.errors.length} rows had issues but were skipped)
                  </span>
                )}
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-destructive">Upload failed with the following errors:</p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {uploadResult.errors.map((error, index) => (
                    <li key={index} className="text-destructive">
                      {error.row > 0 ? `Row ${error.row}: ` : ""}
                      {error.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Preview Table */}
      {leads.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Preview ({leads.length} leads)</CardTitle>
            <CardDescription>Review your lead data before uploading</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Services</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.slice(0, 50).map((lead, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <div className="font-medium">{lead.companyName}</div>
                        {lead.address && <div className="text-xs text-muted-foreground">{lead.address}</div>}
                      </TableCell>
                      <TableCell>{lead.email}</TableCell>
                      <TableCell>{lead.phone}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {lead.services.slice(0, 3).map((service, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">
                              {service}
                            </Badge>
                          ))}
                          {lead.services.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{lead.services.length - 3}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={lead.isContacted ? "default" : "outline"}>
                          {lead.isContacted ? lead.contactStatus || "Contacted" : "New"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {leads.length > 50 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        ... and {leads.length - 50} more leads
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

