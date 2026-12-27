import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import {
  Alert,
  Button,
  Card,
  CardHeader,
  Spinner,
  TextAreaField,
  TextField,
} from '../../../../shared/ui'
import { useCompanyHome, useUpdateCompanyHome } from '../hooks/useSettings'
import { homeSchema, type HomeFormValues } from '../schemas'
import type { CompanyHome } from '../types'

const toFormValues = ({ tagline, terms }: CompanyHome): HomeFormValues => ({
  tagline: tagline ?? '',
  terms: terms ?? '',
})

/** What the company says at the bottom of its website. All of it is optional. */
export function HomeCard() {
  const home = useCompanyHome()
  return (
    <Card>
      <CardHeader
        title="Textos de la web"
        description="Todo es opcional. Lo que dejes vacío se reemplaza por un texto general."
      />
      {home.isPending && <Spinner label="Cargando textos…" />}
      {home.isError && <Alert tone="error">{home.error.message}</Alert>}
      {home.data && <HomeForm home={home.data} />}
    </Card>
  )
}

function HomeForm({ home }: { readonly home: CompanyHome }) {
  const update = useUpdateCompanyHome()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<HomeFormValues>({
    resolver: zodResolver(homeSchema),
    defaultValues: toFormValues(home),
  })

  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: (saved) => reset(toFormValues(saved)),
      onError: (error) => applyFieldErrors(error, ['tagline', 'terms'], setError),
    }),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      {update.isError && <Alert tone="error">{update.error.message}</Alert>}
      <TextField
        label="Frase de la empresa"
        hint="Se ve al pie de la web, debajo del nombre. Hasta 80 caracteres."
        maxLength={80}
        autoComplete="off"
        error={errors.tagline?.message}
        {...register('tagline')}
      />
      <TextAreaField
        label="Condiciones"
        hint="Por ejemplo, equipaje, mascotas o demoras. Se ven al pie, después de los medios de pago. Esos y la cancelación salen solos de tu configuración. Hasta 1000 caracteres."
        rows={5}
        maxLength={1000}
        error={errors.terms?.message}
        {...register('terms')}
      />
      <div className="flex justify-end">
        <Button type="submit" icon={Save} isLoading={update.isPending}>
          Guardar textos
        </Button>
      </div>
    </form>
  )
}
