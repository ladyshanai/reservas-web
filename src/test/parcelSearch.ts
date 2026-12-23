import { http, HttpResponse } from 'msw'
import { filterBookings } from '../features/admin/bookingResults'
import type { AdminParcel, ParcelPage, ParcelSearch } from '../features/admin/types'
import { API } from './handlers'

/** Answers the parcel search as the backend does, over the parcels there are at that moment. */
export function parcelSearch(
  parcels: () => readonly AdminParcel[],
  onSearch?: (search: ParcelSearch) => void,
) {
  return http.post<never, ParcelSearch>(`${API}/admin/parcel-searches`, async ({ request }) => {
    const search = await request.json()
    onSearch?.(search)
    const { items, total, countByStatus } = filterBookings(
      parcels().filter(
        ({ parcel: { date } }) =>
          (search.from === null || date >= search.from) &&
          (search.to === null || date <= search.to),
      ),
      ({ customer, parcel }) => ({ ...parcel, customer }),
      { status: search.status, search: search.text },
    )
    const page = Math.min(search.page, Math.max(0, Math.ceil(total / search.size) - 1))
    const start = page * search.size
    return HttpResponse.json<ParcelPage>({
      items: items.slice(start, start + search.size),
      page,
      size: search.size,
      total,
      countByStatus,
    })
  })
}
