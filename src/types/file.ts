// Matches file-service's FileMetadataResponse exactly.
export interface FileAttachment {
  id: string
  parentType: string
  parentId: string
  uploadedBy: string
  originalFilename: string
  contentType: string
  sizeBytes: number
  createdAt: string
}
