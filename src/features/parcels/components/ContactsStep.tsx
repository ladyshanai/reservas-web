import { useWatch, type UseFormReturn } from 'react-hook-form'
import type { ContactChannel } from '../../../shared/booking/types'
import { CustomerFields } from '../../../shared/forms/CustomerFields'
import {
  Card,
  CardHeader,
  FormSection,
  OptionCardGroup,
  TextField,
  type CardOption,
} from '../../../shared/ui'
import type { ParcelFormValues, Requester } from '../schemas'

export interface ContactsStepProps {
  readonly form: UseFormReturn<ParcelFormValues, unknown, unknown>
  readonly register: UseFormReturn<ParcelFormValues>['register']
  readonly channels: readonly ContactChannel[]
}

const REQUESTER_OPTIONS: readonly (CardOption & { readonly value: Requester })[] = [
  { value: 'SENDER', label: 'Lo entrego yo' },
  { value: 'RECIPIENT', label: 'Lo recibo yo' },
  { value: 'OTHER', label: 'Lo pido para otras personas' },
]

/** Third step: who hands it over, who gets it, and where. Whoever asks writes their own data once. */
export function ContactsStep({ form, register, channels }: ContactsStepProps) {
  const { errors } = form.formState
  const requester = useWatch({ control: form.control, name: 'requester' })
  const own = (
    <CustomerFields register={register} errors={errors} channels={channels} isTitleHidden />
  )

  return (
    <>
      <Card>
        <OptionCardGroup
          legend="¿Quién sos en este envío?"
          options={REQUESTER_OPTIONS}
          {...register('requester')}
        />
      </Card>
      {requester === 'OTHER' && (
        <Card className="flex flex-col gap-4">
          <CardHeader title="Tus datos" />
          {own}
        </Card>
      )}
      <Card className="flex flex-col gap-4">
        <CardHeader title={requester === 'SENDER' ? 'Tus datos y el origen' : 'Quién lo entrega'} />
        {requester === 'SENDER' ? (
          own
        ) : (
          <FormSection columns={2}>
            <TextField
              label="Nombre de quien entrega"
              autoComplete="off"
              error={errors.senderName?.message}
              {...register('senderName')}
            />
            <TextField
              label="Teléfono de quien entrega"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              error={errors.senderPhone?.message}
              {...register('senderPhone')}
            />
          </FormSection>
        )}
        <TextField
          label="Dirección de origen"
          autoComplete={requester === 'SENDER' ? 'street-address' : 'off'}
          error={errors.originAddress?.message}
          {...register('originAddress')}
        />
      </Card>
      <Card className="flex flex-col gap-4">
        <CardHeader
          title={requester === 'RECIPIENT' ? 'Tus datos y el destino' : 'Quién lo recibe'}
        />
        {requester === 'RECIPIENT' ? (
          own
        ) : (
          <FormSection columns={2}>
            <TextField
              label="Nombre de quien recibe"
              autoComplete="off"
              error={errors.recipientName?.message}
              {...register('recipientName')}
            />
            <TextField
              label="Teléfono de quien recibe"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              error={errors.recipientPhone?.message}
              {...register('recipientPhone')}
            />
          </FormSection>
        )}
        <TextField
          label="Dirección de destino"
          autoComplete={requester === 'RECIPIENT' ? 'street-address' : 'off'}
          error={errors.destinationAddress?.message}
          {...register('destinationAddress')}
        />
      </Card>
    </>
  )
}
