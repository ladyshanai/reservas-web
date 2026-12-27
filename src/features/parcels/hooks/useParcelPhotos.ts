import { useMutationState, useQueryClient, type Mutation } from '@tanstack/react-query'
import { MY_BOOKING_KEY } from '../../../shared/booking/myBookingKey'
import { uploadParcelPhoto } from '../api/parcelsApi'

const uploadKey = (code: string) => ['parcels', 'photo-uploads', code] as const

export interface PhotoUpload {
  readonly id: number
  readonly name: string
  readonly status: 'UPLOADING' | 'DONE' | 'FAILED'
  readonly error: string | null
  readonly retry: () => void
}

/**
 * Sends the photos chosen before asking for the parcel, one by one. They live in the query client, so they go on while
 * the customer already sees their code in the next page.
 */
export function useSendParcelPhotos() {
  const queryClient = useQueryClient()
  return (code: string, photos: readonly File[]) => {
    for (const photo of photos) {
      const upload = queryClient.getMutationCache().build(queryClient, {
        mutationKey: uploadKey(code),
        // The same scope runs one after the other: phones send one photo at a time.
        scope: { id: `parcel-photos-${code}` },
        mutationFn: (file: File) => uploadParcelPhoto(code, file),
        onSettled: () => queryClient.invalidateQueries({ queryKey: MY_BOOKING_KEY }),
        // What failed can be sent again until the page is closed.
        gcTime: Infinity,
      })
      // The result of each one is on the screen.
      upload.execute(photo).catch(() => undefined)
    }
  }
}

/** How the photos of a parcel just asked for are going. */
export function useParcelPhotoUploads(code: string): readonly PhotoUpload[] {
  const queryClient = useQueryClient()
  const send = useSendParcelPhotos()
  return useMutationState({
    filters: { mutationKey: uploadKey(code), exact: true },
    select: (mutation): PhotoUpload => {
      const { state, mutationId } = mutation as unknown as Mutation<unknown, Error, File>
      const photo = state.variables
      return {
        id: mutationId,
        name: photo?.name ?? '',
        status:
          state.status === 'success' ? 'DONE' : state.status === 'error' ? 'FAILED' : 'UPLOADING',
        error: state.error?.message ?? null,
        retry: () => {
          queryClient.getMutationCache().remove(mutation)
          if (photo) send(code, [photo])
        },
      }
    },
  })
}
