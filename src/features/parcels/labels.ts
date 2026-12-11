import type { ParcelSize, ParcelType } from './types'

export const PARCEL_TYPE_LABELS: Record<ParcelType, string> = {
  SHIPMENT: 'Envío',
  PICKUP: 'Retiro',
}

export const PARCEL_SIZE_LABELS: Record<ParcelSize, string> = {
  SMALL: 'Chico',
  MEDIUM: 'Mediano',
  LARGE: 'Grande',
}
