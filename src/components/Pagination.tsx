import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Page } from '@/types/common'

interface PaginationProps<T> {
  page: Page<T> | undefined
  onPageChange: (page: number) => void
}

export function Pagination<T>({ page, onPageChange }: PaginationProps<T>) {
  if (!page || page.totalPages <= 1) return null

  return (
    <div className="flex items-center justify-between pt-3">
      <p className="text-xs text-muted-foreground tabular-nums">
        Page {page.number + 1} of {page.totalPages} · {page.totalElements} total
      </p>
      <div className="flex items-center gap-1">
        <Button
          id="btn-page-prev"
          variant="outline"
          size="icon"
          className="h-7 w-7"
          disabled={page.first}
          onClick={() => onPageChange(page.number - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          id="btn-page-next"
          variant="outline"
          size="icon"
          className="h-7 w-7"
          disabled={page.last}
          onClick={() => onPageChange(page.number + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
