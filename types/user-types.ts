
import type { PJSIPChannelConfigDto } from "./pjsip-dto"

export interface User {
  id: string
  email: string
  password: string
  sipUser: string
  sipPass: string
  status: "AVAILABLE" | "UNAVAILABLE" | "OFFLINE" | "BUSY" | "RINGING" | "ON CALL" | string
  roles: "admin" | "user" | "company_user" | string
  companyId?: string
  systemCompany: any
  systemCompanyId: number
  firstName: string
  lastName: string
  name: string
  phoneNumber: string
  extension?: string
  department?: string
  SIPTech: "PJSIP" | "SIP" | "SKINNY" | "IAX"
  profilePicture?: string
  createdAt: string | Date
  updatedAt?: string | Date
  pjsipConfig?: PJSIPChannelConfigDto
}

export interface CreateUserDto {
  email: string
  password: string
  sipUser: string
  sipPass: string
  firstName: string
  lastName: string
  phoneNumber: string
  extension?: string
  department?: string
  roles: string
  status: string
  systemCompanyId: number
  SIPTech: "PJSIP" | "SIP" | "SKINNY" | "IAX"
  pjsipConfig?: PJSIPChannelConfigDto
}

export interface UpdateUserDto extends Partial<CreateUserDto> {
  id: string
}

