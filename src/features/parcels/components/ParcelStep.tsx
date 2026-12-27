import { Armchair, Backpack, CarFront, type LucideIcon } from 'lucide-react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { formatMoney } from '../../../shared/format/money'
import {
  Card,
  CheckboxField,
  MoneyField,
  OptionCardGroup,
  TextAreaField,
  type CardOption,
} from '../../../shared/ui'
import type { Departure } from '../../catalog'
import { useParcelBasePrices } from '../hooks/useParcelBasePrices'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS } from '../labels'
import type { ParcelFormValues } from '../schemas'
import type { ParcelSize } from '../types'
import { PhotoPicker, type PhotoPickerProps } from './PhotoPicker'

export interface ParcelStepProps {
  readonly form: UseFormReturn<ParcelFormValues, unknown, unknown>
  readonly register: UseFormReturn<ParcelFormValues>['register']
  readonly departure: Departure
  readonly photos: PhotoPickerProps
}

const TYPE_OPTIONS: readonly CardOption[] = [
  {
    value: 'SHIPMENT',
    label: PARCEL_TYPE_LABELS.SHIPMENT,
    description: 'Mandás algo a otra persona.',
  },
  {
    value: 'PICKUP',
    label: PARCEL_TYPE_LABELS.PICKUP,
    description: 'La empresa lo busca para vos.',
  },
]

const SIZES: readonly { size: ParcelSize; icon: LucideIcon; description: string }[] = [
  { size: 'SMALL', icon: Backpack, description: 'Entra en una mochila' },
  { size: 'MEDIUM', icon: Armchair, description: 'Entra en un asiento' },
  { size: 'LARGE', icon: CarFront, description: 'Ocupa medio baúl' },
]

/** Second step: what travels. The base prices are only a reference: the company quotes each parcel. */
export function ParcelStep({ form, register, departure, photos }: ParcelStepProps) {
  const { errors } = form.formState
  const cashEnvelope = useWatch({ control: form.control, name: 'cashEnvelope' })
  const { priceOn } = useParcelBasePrices()
  const sizes = SIZES.map(({ size, icon, description }): CardOption => {
    const price = priceOn(departure, size)
    return {
      value: size,
      label: PARCEL_SIZE_LABELS[size],
      description,
      icon,
      detail: price === null ? undefined : formatMoney(price),
      note: price === null ? undefined : 'Precio base',
    }
  })

  return (
    <>
      <Card className="flex flex-col gap-5">
        <OptionCardGroup
          legend="¿Qué necesitás?"
          columns={2}
          options={TYPE_OPTIONS}
          error={errors.type?.message}
          {...register('type')}
        />
        <div className="flex flex-col gap-2">
          <OptionCardGroup
            legend="Tamaño aproximado"
            options={sizes}
            error={errors.size?.message}
            {...register('size')}
          />
          {sizes.some(({ detail }) => detail) && (
            <p className="text-sm text-ink-muted">La empresa te confirma el precio final.</p>
          )}
        </div>
        <TextAreaField
          label="¿Qué es?"
          hint="Por ejemplo: caja con ropa, documentos, repuesto."
          maxLength={500}
          error={errors.description?.message}
          {...register('description')}
        />
        <CheckboxField
          label="Es un sobre con dinero"
          hint="Si lo marcás, indicá el monto que lleva."
          {...register('cashEnvelope')}
        />
        {cashEnvelope && (
          <MoneyField
            label="Monto del sobre"
            error={errors.declaredAmount?.message}
            {...register('declaredAmount')}
          />
        )}
      </Card>
      <PhotoPicker {...photos} />
    </>
  )
}
