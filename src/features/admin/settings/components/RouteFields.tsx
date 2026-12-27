import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { CheckboxField, FormSection, TextField } from '../../../../shared/ui'
import type { RouteValues } from '../types'

export interface RouteFieldsProps {
  readonly register: UseFormRegister<RouteValues>
  readonly errors: FieldErrors<RouteValues>
  /** Name of the service with trips on request; null if the company does not offer it. */
  readonly onRequestService: string | null
}

/** Name, ends and use of a route: shared by the edit and the new route forms. */
export function RouteFields({ register, errors, onRequestService }: RouteFieldsProps) {
  return (
    <>
      <FormSection columns={2}>
        <TextField
          label="Origen"
          maxLength={80}
          error={errors.origin?.message}
          {...register('origin')}
        />
        <TextField
          label="Destino"
          maxLength={80}
          error={errors.destination?.message}
          {...register('destination')}
        />
      </FormSection>
      <TextField
        label="Nombre"
        hint="Es lo que ven los clientes, por ejemplo «Rojas a Capital»."
        maxLength={80}
        error={errors.name?.message}
        {...register('name')}
      />
      {onRequestService && (
        <CheckboxField
          label={`Se ofrece en «${onRequestService}»`}
          hint="El cliente lo elige al reservar."
          {...register('onRequest')}
        />
      )}
    </>
  )
}
