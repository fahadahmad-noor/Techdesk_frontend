import axiosInstance from '@/lib/axiosInstance'
import type { SuggestFixRequest, SuggestFixResponse } from '@/types/ticket'

export const aiApi = {
  suggestFix: (data: SuggestFixRequest) =>
    axiosInstance.post<SuggestFixResponse>('/tickets/ai/suggest-fix', data).then((r) => r.data),
}
