
"use client"

import type React from "react"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Send, Upload, Users, User, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import axiosClient from "@/lib/axiosClient"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const singleSMSSchema = z.object({
  phoneNumber: z
    .string()
    .min(1, "Phone number is required")
    .regex(/^\+?[\d\s\-()]+$/, "Invalid phone number format"),
  message: z.string().min(1, "Message is required").max(1600, "Message too long (max 1600 characters)"),
  senderId: z.string().min(1, "Sender ID is required").max(11, "Sender ID too long (max 11 characters)"),
  route: z.number().optional(),
  service: z.enum(["DIAMOND", "GOLD", "SILVER"])
})

const bulkSMSSchema = z.object({
  phoneNumbers: z
    .string()
    .min(1, "Phone numbers are required")
    .refine((val) => {
      const numbers = val.split("\n").filter((n) => n.trim())
      return numbers.length > 0 && numbers.every((n) => /^\+?[\d\s\-()]+$/.test(n.trim()))
    }, "Invalid phone number format in list"),
  message: z.string().min(1, "Message is required").max(1600, "Message too long (max 1600 characters)"),
  senderId: z.string().min(1, "Sender ID is required").max(11, "Sender ID too long (max 11 characters)"),
  route: z.number().optional(),
  service: z.enum(["DIAMOND", "GOLD", "SILVER"])
})

type SingleSMSForm = z.infer<typeof singleSMSSchema>
type BulkSMSForm = z.infer<typeof bulkSMSSchema>

interface SMSSendModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

interface SMSAPIRequest {
  route?: number
  action: string
  numbers: string | string[]
  message: string
  sender: string
}

interface SMSAPIResponse {
  status: string
  message: string
  error?: string
}

export function SMSSendModal({ open, onOpenChange, onSuccess }: SMSSendModalProps) {
  const [activeTab, setActiveTab] = useState("bulk")
  const [sending, setSending] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const { toast } = useToast()

  const singleForm = useForm<SingleSMSForm>({
    resolver: zodResolver(singleSMSSchema),
    defaultValues: {
      phoneNumber: "",
      message: "",
      senderId: "",
      route: 1,
      service: "DIAMOND"
    },
  })

  const bulkForm = useForm<BulkSMSForm>({
    resolver: zodResolver(bulkSMSSchema),
    defaultValues: {
      phoneNumbers: "",
      message: "",
      senderId: "",
      route: 1,
      service: "DIAMOND"
    },
  })

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setUploadedFile(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        const content = e.target?.result as string
        const phoneNumbers = content
          .split(/[\n,;]/)
          .map((num) => num.trim())
          .filter((num) => num.length > 0)
          .join("\n")

        bulkForm.setValue("phoneNumbers", phoneNumbers)
      }
      reader.readAsText(file)
    }
  }


  const sendSingleSMS = async (data: SingleSMSForm) => {
    try {
      setSending(true);

      const apiPayload: SMSAPIRequest = {
        route: data.route,
        action: "sendmessage",
        numbers: data.phoneNumber,
        message: data.message,
        sender: data.senderId,
      };

      const endpoint =
        data.service === "DIAMOND"
          ? "/sms/limitless/send"
          : "/sms/commpeak/send";

      const response = await axiosClient.post<SMSAPIResponse>(
        endpoint,
        apiPayload,
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (response.data.status === "queued") {
        toast({
          title: "Success",
          description: response.data.message || "SMS sent successfully",
        });
        singleForm.reset();
        onSuccess();
        onOpenChange(false);
      } else {
        throw new Error(response.data.error || response.data.message || "Failed to send SMS");
      }
    } catch (error: any) {
      console.log(error);
      toast({
        title: "Error",
        description:
          error.response?.data?.message || error.response?.data?.error || error.message || "Failed to send SMS",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };



  const sendBulkSMS = async (data: BulkSMSForm) => {
    try {
      setSending(true);

      const phoneNumbersArray = data.phoneNumbers
        .split("\n")
        .map((num) => num.trim())
        .filter((num) => num.length > 0);

      const apiPayload: SMSAPIRequest = {
        route: data.route,
        action: "sendmessage",
        numbers: phoneNumbersArray,
        message: data.message,
        sender: data.senderId,
      };

      // 🌟 Dynamic endpoint selection based on service
      let endpoint = "";

      switch (data.service) {
        case "DIAMOND":
          endpoint = "/sms/limitless/send";
          break;
        case "GOLD":
          endpoint = "/sms/smppsmsrequest/send";
          break;
        case "SILVER":
          endpoint = "/sms/topying/send";
          break;
        default:
          toast({
            title: "Invalid Service",
            description: "You should choose one of the service",
            variant: "destructive"
          })
          return
      }
      console.log(data.service)

      const response = await axiosClient.post<SMSAPIResponse>(
        endpoint,
        apiPayload,
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (response.data.status === "queued") {
        const recipientCount = phoneNumbersArray.length;

        toast({
          title: "Success",
          description:
            response.data.message ||
            `Bulk SMS sent to ${recipientCount} recipient${recipientCount !== 1 ? "s" : ""}! ✨`,
        });

        bulkForm.reset();
        setUploadedFile(null);
        onSuccess();
        onOpenChange(false);
      } else {
        throw new Error(response.data.message || response.data.error || "Failed to send bulk SMS");
      }
    } catch (error: any) {
      console.log(error);
      toast({
        title: "Error",
        description:
          error.response?.data?.error || error.response?.data?.message || error.message || "Failed to send bulk SMS",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };
  const getPhoneNumberCount = (phoneNumbers: string) => {
    return phoneNumbers.split("\n").filter((num) => num.trim().length > 0).length
  }

  const getMessageCost = (message: string, count = 1) => {
    const smsLength = 160
    const segments = Math.ceil(message.length / smsLength)
    const costPerSegment = 0.05 // Example cost
    return (segments * costPerSegment * count).toFixed(4)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send SMS
          </DialogTitle>
          <DialogDescription>Send SMS messages to single or multiple recipients</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* <TabsList className="grid w-full grid-cols-1"> */}
          {/* <TabsTrigger value="single" className="flex items-center gap-2"> */}
          {/*   <User className="h-4 w-4" /> */}
          {/*   Single SMS */}
          {/* </TabsTrigger> */}
          {/*   <TabsTrigger value="bulk" className="flex items-center gap-2"> */}
          {/*     <Users className="h-4 w-4" /> */}
          {/*     Bulk SMS */}
          {/*   </TabsTrigger> */}
          {/* </TabsList> */}

          {/* <TabsContent value="single" className="space-y-4"> */}
          {/*   <form onSubmit={singleForm.handleSubmit(sendSingleSMS)} className="space-y-4"> */}
          {/*     <div className="space-y-2"> */}
          {/*       <Label htmlFor="single-phone">Phone Number</Label> */}
          {/*       <Input id="single-phone" placeholder="+1234567890" {...singleForm.register("phoneNumber")} /> */}
          {/*       {singleForm.formState.errors.phoneNumber && ( */}
          {/*         <p className="text-sm text-destructive">{singleForm.formState.errors.phoneNumber.message}</p> */}
          {/*       )} */}
          {/*     </div> */}
          {/*     <div className="space-y-2"> */}
          {/*       <Label id="service-types">Service</Label> */}
          {/*       <Select */}
          {/*         value={singleForm.watch("service")?.toString()} */}
          {/*         onValueChange={(value) => singleForm.setValue("service", value as "DIAMOND" | "GOLD" | "SILVER")} */}
          {/*       > */}
          {/*         <SelectTrigger> */}
          {/*           <SelectValue placeholder="Select route" /> */}
          {/*         </SelectTrigger> */}
          {/*         <SelectContent> */}
          {/*           {["DIAMOND", "GOLD"].map((route) => ( */}
          {/*             <SelectItem key={route} value={route.toString()}> */}
          {/*               Use {route} */}
          {/*             </SelectItem> */}
          {/*           ))} */}
          {/*         </SelectContent> */}
          {/*       </Select> */}
          {/*     </div> */}

          {/*     <div className="space-y-2"> */}
          {/*       <Label htmlFor="single-sender">Sender ID</Label> */}
          {/*       <Input id="single-sender" placeholder="YourBrand" maxLength={11} {...singleForm.register("senderId")} /> */}
          {/*       {singleForm.formState.errors.senderId && ( */}
          {/*         <p className="text-sm text-destructive">{singleForm.formState.errors.senderId.message}</p> */}
          {/*       )} */}
          {/*     </div> */}
          {/*     {singleForm.getValues("service") === "DIAMOND" && ( */}
          {/*       <div className="space-y-2"> */}
          {/*         <Label htmlFor="single-route">Route Number</Label> */}
          {/*         <Select */}
          {/*           value={singleForm.watch("route")?.toString()} */}
          {/*           onValueChange={(value) => singleForm.setValue("route", Number.parseInt(value))} */}
          {/*         > */}
          {/*           <SelectTrigger> */}
          {/*             <SelectValue placeholder="Select route" /> */}
          {/*           </SelectTrigger> */}
          {/*           <SelectContent> */}
          {/*             {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((route) => ( */}
          {/*               <SelectItem key={route} value={route.toString()}> */}
          {/*                 Route {route} */}
          {/*               </SelectItem> */}
          {/*             ))} */}
          {/*           </SelectContent> */}
          {/*         </Select> */}
          {/*         {singleForm.formState.errors.route && ( */}
          {/*           <p className="text-sm text-destructive">{singleForm.formState.errors.route.message}</p> */}
          {/*         )} */}
          {/*       </div> */}
          {/*     )} */}

          {/*     <div className="space-y-2"> */}
          {/*       <Label htmlFor="single-message">Message</Label> */}
          {/*       <Textarea */}
          {/*         id="single-message" */}
          {/*         placeholder="Enter your message here..." */}
          {/*         rows={4} */}
          {/*         maxLength={1600} */}
          {/*         {...singleForm.register("message")} */}
          {/*       /> */}
          {/*       <div className="flex justify-between text-sm text-muted-foreground"> */}
          {/*         <span>{singleForm.watch("message")?.length || 0}/1600 characters</span> */}
          {/*         <span>Estimated cost: ${getMessageCost(singleForm.watch("message") || "")}</span> */}
          {/*       </div> */}
          {/*       {singleForm.formState.errors.message && ( */}
          {/*         <p className="text-sm text-destructive">{singleForm.formState.errors.message.message}</p> */}
          {/*       )} */}
          {/*     </div> */}

          {/*     <Button type="submit" disabled={sending} className="w-full"> */}
          {/*       {sending ? ( */}
          {/*         <> */}
          {/*           <Loader2 className="mr-2 h-4 w-4 animate-spin" /> */}
          {/*           Sending... */}
          {/*         </> */}
          {/*       ) : ( */}
          {/*         <> */}
          {/*           <Send className="mr-2 h-4 w-4" /> */}
          {/*           Send SMS */}
          {/*         </> */}
          {/*       )} */}
          {/*     </Button> */}
          {/*   </form> */}
          {/* </TabsContent> */}

          <TabsContent value="bulk" className="space-y-4">
            <form onSubmit={bulkForm.handleSubmit(sendBulkSMS)} className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Phone Numbers</CardTitle>
                  <CardDescription>Enter phone numbers (one per line) or upload a file</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept=".txt,.csv"
                      onChange={handleFileUpload}
                      className="hidden"
                      id="file-upload"
                    />
                    <Label htmlFor="file-upload" className="cursor-pointer">
                      <Button type="button" variant="outline" className="gap-2" asChild>
                        <span>
                          <Upload className="h-4 w-4" />
                          Upload File
                        </span>
                      </Button>
                    </Label>
                    {uploadedFile && <Badge variant="secondary">{uploadedFile.name}</Badge>}
                  </div>

                  <Textarea
                    placeholder="Enter phone numbers (one per line)&#10;+1234567890&#10;+0987654321"
                    rows={6}
                    {...bulkForm.register("phoneNumbers")}
                  />
                  {bulkForm.formState.errors.phoneNumbers && (
                    <p className="text-sm text-destructive">{bulkForm.formState.errors.phoneNumbers.message}</p>
                  )}

                  {bulkForm.watch("phoneNumbers") && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="h-4 w-4" />
                      <span>{getPhoneNumberCount(bulkForm.watch("phoneNumbers"))} recipients</span>
                    </div>
                  )}
                </CardContent>
              </Card>
              <div className="space-y-2">
                <Label id="service-types">Service</Label>
                <Select
                  value={bulkForm.watch("service")?.toString()}
                  onValueChange={(value) => bulkForm.setValue("service", value as "DIAMOND" | "GOLD" | "SILVER")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select route" />
                  </SelectTrigger>
                  <SelectContent>
                    {["DIAMOND", "GOLD", "SILVER"].map((route) => (
                      <SelectItem key={route} value={route.toString()}>
                        Use {route}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>


              {
                bulkForm.getValues("service") === "GOLD" ? (
                  <div className="space-y-2">
                    <Label htmlFor="bulk-sender">Sender ID</Label>
                    <Select
                      value={bulkForm.watch("senderId")?.toString()}
                      onValueChange={(value) => bulkForm.setValue("senderId", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select route" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem key={"global"} value={"GLOBAL"}>
                          GLOBAL
                        </SelectItem>
                        <SelectItem key={"lowell"} value={"LOWELL"}>
                          LOWELL
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {bulkForm.formState.errors.senderId && (
                      <p className="text-sm text-destructive">{bulkForm.formState.errors.senderId.message}</p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="bulk-sender">Sender ID</Label>
                    <Input id="bulk-sender" placeholder="YourBrand" maxLength={11} {...bulkForm.register("senderId")} />
                    {bulkForm.formState.errors.senderId && (
                      <p className="text-sm text-destructive">{bulkForm.formState.errors.senderId.message}</p>
                    )}
                  </div>
                )
              }

              {bulkForm.getValues("service") !== "GOLD" && (
                <div className="space-y-2">
                  <Label htmlFor="single-route">Route Number</Label>
                  <Select
                    value={bulkForm.watch("route")?.toString()}
                    onValueChange={(value) => bulkForm.setValue("route", Number.parseInt(value))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select route" />
                    </SelectTrigger>
                    {
                      bulkForm.getValues("service") === "SILVER" ? (
                        <SelectContent>
                          {[242, 240, 260, 272].map((route, _index) => {
                            const country = ["Norway", "Sweden", "Poland", "Ireland"]
                            return (
                              <SelectItem key={route} value={route.toString()}>
                                {country[_index]}
                              </SelectItem>
                            )
                          })}
                        </SelectContent>
                      ) : (
                        <SelectContent>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((route) => (
                            <SelectItem key={route} value={route.toString()}>
                              Route {route}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      )
                    }

                  </Select>
                  {bulkForm.formState.errors.route && (
                    <p className="text-sm text-destructive">{bulkForm.formState.errors.route.message}</p>
                  )}
                </div>
              )}
              <div className="space-y-2">

                <Label htmlFor="bulk-message">Message</Label>
                <Textarea
                  id="bulk-message"
                  placeholder="Enter your message here..."
                  rows={4}
                  maxLength={1600}
                  {...bulkForm.register("message")}
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{bulkForm.watch("message")?.length || 0}/1600 characters</span>
                  <span>
                    Estimated cost: $
                    {getMessageCost(
                      bulkForm.watch("message") || "",
                      getPhoneNumberCount(bulkForm.watch("phoneNumbers") || ""),
                    )}
                  </span>
                </div>
                {bulkForm.formState.errors.message && (
                  <p className="text-sm text-destructive">{bulkForm.formState.errors.message.message}</p>
                )}
              </div>

              <Separator />

              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Summary</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Recipients:</span>
                    <span>{getPhoneNumberCount(bulkForm.watch("phoneNumbers") || "")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Route:</span>
                    <span>Route {bulkForm.watch("route")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Message length:</span>
                    <span>{bulkForm.watch("message")?.length || 0} characters</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>Total cost:</span>
                    <span>
                      $
                      {getMessageCost(
                        bulkForm.watch("message") || "",
                        getPhoneNumberCount(bulkForm.watch("phoneNumbers") || ""),
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <Button type="submit" disabled={sending} className="w-full">
                {sending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending Bulk SMS...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Bulk SMS
                  </>
                )}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

