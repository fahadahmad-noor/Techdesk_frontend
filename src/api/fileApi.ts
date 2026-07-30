import axiosInstance from '@/lib/axiosInstance'
import type { FileAttachment } from '@/types/file'

export const fileApi = {
  upload: (file: File, parentType: 'TICKET' | 'GADGET_REQUEST', parentId: string) => {
    const form = new FormData()
    form.append('file', file)
    form.append('parentType', parentType)
    form.append('parentId', parentId)
    return axiosInstance
      .post<FileAttachment>('/files/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data)
  },

  list: (parentType: string, parentId: string) =>
    axiosInstance
      .get<FileAttachment[]>('/files', { params: { parentType, parentId } })
      .then((r) => r.data),

  // Backend route is GET /files/{id} (returns the binary directly), not /files/{id}/download —
  // there is no separate download sub-route.
  download: (id: string) =>
    axiosInstance.get(`/files/${id}`, { responseType: 'blob' }).then((r) => r.data),

  // No delete capability exists in file-service at all (no endpoint, no service method, no
  // soft-delete column) — removed rather than calling a route that doesn't exist.
}
