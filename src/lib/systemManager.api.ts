// lib/systemManager.api.ts
import axiosClient from "@/lib/axiosClient" // <- your provided axiosClient file

// ---------- Types ----------
export type SettingDTO = {
  id: string
  blastCount: number
  callLimit: number
  introFileUrl?: string | null
}
export interface DIDNumberDTO {
  id: string
  didNumber: string
  createdAt: string
  updatedAt: string
  sIPEndpointsId: string
}

export type SipEndpointDTO = {
  id: string
  name: string
  ipHost: string
  sipTech: "pjsip" | "chan_sip" | string
  createdAt: string
  updatedAt: string
  settings: SettingDTO[]
  DIDNumbers: DIDNumberDTO[]
}

export type ExtensionDTO = {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  settings: SettingDTO[]
}

// ---------- DTOs you send ----------
export type CreateSipEndpointDto = {
  name: string
  ipHost?: string
  sipTech?: "pjsip" | "chan_sip"
}
export type UpdateSipEndpointDto = Partial<CreateSipEndpointDto>

export type CreateExtensionDto = { name: string }
export type UpdateExtensionDto = Partial<CreateExtensionDto>

// ---------- Extensions ----------
export async function createExtension(payload: CreateExtensionDto) {
  // NOTE the trailing slash as you requested
  const { data } = await axiosClient.post<ExtensionDTO>("/system-manager/create-extension/", payload)
  return data
}

export async function findExtensions(search?: string) {
  const { data } = await axiosClient.get<ExtensionDTO[]>("/system-manager/extensions", {
    params: search ? { search } : undefined,
  })
  return data
}

export async function findExtension(id: string) {
  const { data } = await axiosClient.get<ExtensionDTO>(`/system-manager/extensions/${id}`)
  return data
}

export async function updateExtension(id: string, payload: UpdateExtensionDto) {
  const { data } = await axiosClient.patch<ExtensionDTO>(`/system-manager/extensions/${id}`, payload)
  return data
}

export async function removeExtension(id: string) {
  const { data } = await axiosClient.delete<{ success: true }>(`/system-manager/extensions/${id}`)
  return data
}

// ---------- SIP Endpoints ----------
export async function createSipEndpoint(payload: CreateSipEndpointDto) {
  // NOTE singular route per your controller
  const { data } = await axiosClient.post<SipEndpointDTO>("/system-manager/sip-endpoint", payload)
  return data
}

export async function findSipEndpoints(search?: string) {
  const { data } = await axiosClient.get<SipEndpointDTO[]>("/system-manager/sip-endpoints", {
    params: search ? { search } : undefined,
  })
  return data
}

export async function findSipEndpoint(id: string) {
  const { data } = await axiosClient.get<SipEndpointDTO>(`/system-manager/sip-endpoints/${id}`)
  return data
}

export async function updateSipEndpoint(id: string, payload: UpdateSipEndpointDto) {
  const { data } = await axiosClient.patch<SipEndpointDTO>(`/system-manager/sip-endpoints/${id}`, payload)
  return data
}

export async function removeSipEndpoint(id: string) {
  const { data } = await axiosClient.delete<{ success: true }>(`/system-manager/sip-endpoints/${id}`)
  return data
}

