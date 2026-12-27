import { useEffect, useState } from 'react'

/** Address of a file in memory, for an image or a download. Released with the component. */
export function useObjectUrl(file: File): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const created = URL.createObjectURL(file)
    // oxlint-disable-next-line react/set-state-in-effect -- the address exists only while this effect does
    setUrl(created)
    return () => URL.revokeObjectURL(created)
  }, [file])
  return url
}
