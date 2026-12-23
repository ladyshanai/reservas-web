import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { PHONE_HINT } from '../../../../shared/forms/PhoneField'
import { Alert, Button, Card, CardHeader, Spinner, TextField } from '../../../../shared/ui'
import { useCompanyContact, useUpdateCompanyContact } from '../hooks/useSettings'
import { contactSchema, type ContactFormValues } from '../schemas'
import type { CompanyContact } from '../types'

const toFormValues = ({ whatsapp, email }: CompanyContact): ContactFormValues => ({
  whatsapp: whatsapp ?? '',
  email: email ?? '',
})

/** WhatsApp and email customers see at the bottom of the website. */
export function ContactTab() {
  const contact = useCompanyContact()
  return (
    <Card className="max-w-2xl">
      <CardHeader
        title="Contacto para tus clientes"
        description="Se ve al pie de la web de reservas. Lo que dejes vacío no se muestra."
      />
      {contact.isPending && <Spinner label="Cargando contacto…" />}
      {contact.isError && <Alert tone="error">{contact.error.message}</Alert>}
      {contact.data && <ContactForm contact={contact.data} />}
    </Card>
  )
}

function ContactForm({ contact }: { readonly contact: CompanyContact }) {
  const update = useUpdateCompanyContact()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: toFormValues(contact),
  })

  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: (saved) => reset(toFormValues(saved)),
      onError: (error) => applyFieldErrors(error, ['whatsapp', 'email'], setError),
    }),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      {update.isError && <Alert tone="error">{update.error.message}</Alert>}
      <TextField
        label="WhatsApp"
        type="tel"
        inputMode="tel"
        hint={PHONE_HINT}
        maxLength={30}
        error={errors.whatsapp?.message}
        {...register('whatsapp')}
      />
      <TextField
        label="Email"
        type="email"
        inputMode="email"
        maxLength={254}
        error={errors.email?.message}
        {...register('email')}
      />
      <div className="flex justify-end">
        <Button type="submit" icon={Save} isLoading={update.isPending}>
          Guardar contacto
        </Button>
      </div>
    </form>
  )
}
