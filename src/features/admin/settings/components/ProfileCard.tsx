import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { Alert, Button, Card, CardHeader, ColorField, TextField } from '../../../../shared/ui'
import {
  DEFAULT_ACCENT,
  DEFAULT_PRIMARY,
  isReadablePrimary,
  readableTone,
  safeColor,
} from '../../../company'
import { useUpdateCompanyProfile } from '../hooks/useSettings'
import { profileSchema, type ProfileFormValues } from '../schemas'
import type { CompanyProfile } from '../types'
import { BrandPreview } from './BrandPreview'

const toFormValues = (profile: CompanyProfile): ProfileFormValues => ({
  name: profile.name,
  primaryColor: (profile.primaryColor ?? DEFAULT_PRIMARY).toUpperCase(),
  secondaryColor: (profile.secondaryColor ?? DEFAULT_ACCENT).toUpperCase(),
})

/** Name and colors, with a preview of how they look before saving them. */
export function ProfileCard({ profile }: { readonly profile: CompanyProfile }) {
  const update = useUpdateCompanyProfile()
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: toFormValues(profile),
  })
  const [name, primaryColor, secondaryColor] = useWatch({
    control,
    name: ['name', 'primaryColor', 'secondaryColor'],
  })
  const primary = safeColor(primaryColor)
  const betterTone = primary && !isReadablePrimary(primary) ? readableTone(primary) : null

  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: (saved) => reset(toFormValues(saved)),
      onError: (error) =>
        applyFieldErrors(error, ['name', 'primaryColor', 'secondaryColor'], setError),
    }),
  )

  return (
    <Card>
      <CardHeader
        title="Nombre y colores"
        description="Se ven en la web de reservas, en los comprobantes y en este panel."
      />
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {update.isError && <Alert tone="error">{update.error.message}</Alert>}
        <TextField
          label="Nombre de la empresa"
          maxLength={120}
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={control}
            name="primaryColor"
            render={({ field }) => (
              <ColorField
                label="Color principal"
                hint="Para botones y enlaces."
                error={errors.primaryColor?.message}
                {...field}
              />
            )}
          />
          <Controller
            control={control}
            name="secondaryColor"
            render={({ field }) => (
              <ColorField
                label="Color secundario"
                hint="Para detalles y las iniciales del logo."
                error={errors.secondaryColor?.message}
                {...field}
              />
            )}
          />
        </div>
        {betterTone && (
          <Alert tone="warning">
            <p>Ese color principal es muy claro: los enlaces no se leerían bien.</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-2"
              onClick={() =>
                setValue('primaryColor', betterTone.toUpperCase(), {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            >
              Usar un tono más oscuro ({betterTone.toUpperCase()})
            </Button>
          </Alert>
        )}
        <BrandPreview
          name={name}
          logoUrl={profile.logoUrl}
          primaryColor={primary}
          secondaryColor={safeColor(secondaryColor)}
        />
        <div className="flex justify-end">
          <Button type="submit" icon={Save} isLoading={update.isPending}>
            Guardar nombre y colores
          </Button>
        </div>
      </form>
    </Card>
  )
}
