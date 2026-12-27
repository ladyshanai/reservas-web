import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { Alert, Button, TextAreaField } from '../../../../shared/ui'
import { serviceOf } from '../../../services'
import type { AdminOffering } from '../../types'
import { useDescribeOffering } from '../hooks/useSettings'
import { descriptionSchema, type DescriptionFormValues } from '../schemas'

/** What the website says about a service: the text of the company, or the general one until it writes it. */
export function ServiceDescription({ offering }: { readonly offering: AdminOffering }) {
  const [isEditing, setIsEditing] = useState(false)
  const text = offering.description ?? serviceOf(offering.code)?.description
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      {isEditing ? (
        <DescriptionForm offering={offering} onClose={() => setIsEditing(false)} />
      ) : (
        <>
          {text && (
            <p className="text-sm wrap-anywhere text-ink">
              <span className="font-medium">En la web: </span>
              {text}
            </p>
          )}
          <Button variant="secondary" icon={Pencil} onClick={() => setIsEditing(true)}>
            Editar descripción
          </Button>
        </>
      )}
    </div>
  )
}

function DescriptionForm({
  offering,
  onClose,
}: {
  readonly offering: AdminOffering
  readonly onClose: () => void
}) {
  const describe = useDescribeOffering(offering.id)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DescriptionFormValues>({
    resolver: zodResolver(descriptionSchema),
    defaultValues: { description: offering.description ?? '' },
  })

  const onSubmit = handleSubmit(({ description }) =>
    describe.mutate(description, {
      onSuccess: onClose,
      onError: (error) => applyFieldErrors(error, ['description'], setError),
    }),
  )

  return (
    <form className="flex flex-col gap-3" onSubmit={onSubmit} noValidate>
      {describe.isError && <Alert tone="error">{describe.error.message}</Alert>}
      <TextAreaField
        label="Descripción en la web"
        hint="Hasta 200 caracteres. Si la dejás vacía, se usa un texto general."
        maxLength={200}
        autoFocus
        error={errors.description?.message}
        {...register('description')}
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose} disabled={describe.isPending}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={describe.isPending}>
          Guardar descripción
        </Button>
      </div>
    </form>
  )
}
