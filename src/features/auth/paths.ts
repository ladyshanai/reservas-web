import { ADMIN_PATH } from '../../shared/routing/paths'

/** Only the company logs in, so the login lives inside the panel's area. */
export const LOGIN_PATH = `${ADMIN_PATH}/ingresar`

/** Where someone of the staff chooses their password, with the link they were given (AccountLinks in the backend). */
export const ACCESS_LINK_PATH = `${ADMIN_PATH}/acceso`
