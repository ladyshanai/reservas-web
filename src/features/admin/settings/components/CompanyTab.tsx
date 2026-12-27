import { Alert, Spinner } from '../../../../shared/ui'
import { useCompanyProfile } from '../hooks/useSettings'
import { ContactCard } from './ContactCard'
import { HomeCard } from './HomeCard'
import { LogoCard } from './LogoCard'
import { ProfileCard } from './ProfileCard'

/** "Empresa": how the company looks, what its website says and how customers reach it. */
export function CompanyTab() {
  const profile = useCompanyProfile()
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {profile.isPending && <Spinner label="Cargando datos de la empresa…" />}
      {profile.isError && <Alert tone="error">{profile.error.message}</Alert>}
      {profile.data && (
        <>
          <ProfileCard profile={profile.data} />
          <LogoCard profile={profile.data} />
        </>
      )}
      <HomeCard />
      <ContactCard />
    </div>
  )
}
