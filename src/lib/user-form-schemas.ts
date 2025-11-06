
import { z } from "zod"

export const userFormSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  sipUser: z.string().min(3, "SIP username must be at least 3 characters"),
  sipPass: z.string().min(6, "SIP password must be at least 6 characters"),
  phoneNumber: z.string().min(10, "Phone number must be at least 10 digits"),
  extension: z.string().optional(),
  department: z.string().optional(),
  roles: z.string().min(1, "Role is required"),
  status: z.string().min(1, "Status is required"),
  systemCompanyId: z.number().min(1, "Company selection is required"),
  SIPTech: z.enum(["PJSIP", "SIP", "SKINNY", "IAX"]),
})

export const pjsipEndpointSchema = z.object({
  context: z.string().default("default"),
  disallow: z.string().default("all"),
  allow: z.string().default("ulaw,alaw,gsm"),
  transport: z.enum(["udp", "tcp", "tls", "ws", "wss"]).default("udp"),
  rtp_symmetric: z.boolean().default(true),
  force_rport: z.boolean().default(true),
  rewrite_contact: z.boolean().default(true),
  callerid: z.string().optional(),
  max_audio_streams: z.number().default(1),
  max_video_streams: z.number().default(0),
  ice_support: z.boolean().default(false),
  use_ptime: z.boolean().default(true),
  media_encryption: z.string().default("no"),
  dtmf_mode: z.string().default("rfc4733"),
})

export const pjsipAuthSchema = z.object({
  auth_type: z.string().default("userpass"),
  username: z.string(),
  password: z.string(),
  realm: z.string().default("asterisk"),
  nonce_lifetime: z.string().default("32"),
})

export const pjsipAorSchema = z.object({
  max_contacts: z.number().default(1),
  minimum_expiration: z.number().default(60),
  default_expiration: z.number().default(3600),
  qualify_frequency: z.string().default("60"),
  authenticate_qualify: z.boolean().default(false),
  remove_existing: z.boolean().default(true),
})

export type UserFormData = z.infer<typeof userFormSchema>

