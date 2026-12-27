import { Alert, CardHeader, Spinner } from '../../../../shared/ui'
import { useCurrentUser } from '../../../auth'
import { SettingsColumns } from '../components/SettingsColumns'
import { InviteMemberForm } from './InviteMemberForm'
import { TeamMemberItem } from './TeamMemberItem'
import { useTeam } from './useTeam'

/** "Equipo": who gets into the panel of the company, and what each one can do. */
export function TeamTab() {
  const team = useTeam()
  const { data: user } = useCurrentUser()
  return (
    <SettingsColumns
      list={
        <>
          <CardHeader
            title="Tu equipo"
            description="Un operador maneja reservas, paquetes, viajes y cobros. Un administrador, además, la configuración, las devoluciones y el equipo."
          />
          {team.isPending && <Spinner label="Cargando equipo…" />}
          {team.isError && <Alert tone="error">{team.error.message}</Alert>}
          {team.data && (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
              {team.data.map((member) => (
                <TeamMemberItem key={member.id} member={member} isSelf={member.id === user?.id} />
              ))}
            </ul>
          )}
        </>
      }
      form={<InviteMemberForm />}
    />
  )
}
