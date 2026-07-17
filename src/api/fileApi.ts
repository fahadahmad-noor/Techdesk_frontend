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

  download: (id: string) =>
    axiosInstance.get(`/files/${id}/download`, { responseType: 'blob' }).then((r) => r.data),

  delete: (id: string) =>
    axiosInstance.delete(`/files/${id}`).then((r) => r.data),
}
