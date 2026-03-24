import { useEffect, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Form,
  Pagination,
  Spinner,
  Table,
} from 'react-bootstrap'
import { deleteDocument, getDocuments, uploadDocument } from '../api'

const statusVariant = {
  COMPLETED: 'success',
  PROCESSING: 'warning',
  PENDING: 'info',
  FAILED: 'danger',
}

const DocumentsPage = () => {
  const [selectedFile, setSelectedFile] = useState(null)
  const [documents, setDocuments] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const loadDocuments = async (targetPage = page) => {
    setError('')
    setLoading(true)
    try {
      const data = await getDocuments(targetPage)
      setDocuments(data.content || [])
      setTotalPages(data.totalPages || 1)
      setPage(data.number || targetPage)
    } catch (err) {
      setError(err.message || 'Failed to fetch documents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments(0)
  }, [])

  const handleUpload = async (event) => {
    event.preventDefault()
    if (!selectedFile) {
      return
    }
    setError('')
    setUploading(true)
    try {
      await uploadDocument(selectedFile)
      setSelectedFile(null)
      await loadDocuments(0)
    } catch (err) {
      setError(err.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this document?')) {
      return
    }
    setDeletingId(id)
    setError('')
    try {
      await deleteDocument(id)
      await loadDocuments(page)
    } catch (err) {
      setError(err.message || 'Delete failed')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div>
      <h1 className="h3 mb-4">Documents</h1>
      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="mb-4 shadow-sm">
        <Card.Body>
          <Form onSubmit={handleUpload} className="d-flex gap-2 flex-wrap">
            <Form.Control
              type="file"
              accept="application/pdf"
              onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
            />
            <Button type="submit" disabled={!selectedFile || uploading}>
              {uploading ? <Spinner animation="border" size="sm" /> : 'Upload PDF'}
            </Button>
          </Form>
        </Card.Body>
      </Card>

      <Card className="shadow-sm">
        <Card.Body>
          {loading ? (
            <div className="text-center py-4">
              <Spinner animation="border" />
            </div>
          ) : (
            <>
              <Table responsive hover>
                <thead>
                  <tr>
                    <th>Filename</th>
                    <th>Status</th>
                    <th>Chunks</th>
                    <th>Created</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {documents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted py-4">
                        No documents yet
                      </td>
                    </tr>
                  ) : (
                    documents.map((document) => (
                      <tr key={document.id}>
                        <td>{document.filename}</td>
                        <td>
                          <Badge bg={statusVariant[document.status] || 'secondary'}>
                            {document.status}
                          </Badge>
                        </td>
                        <td>{document.chunkCount ?? '-'}</td>
                        <td>{new Date(document.createdAt).toLocaleString()}</td>
                        <td className="text-end">
                          <Button
                            variant="outline-danger"
                            size="sm"
                            disabled={deletingId === document.id}
                            onClick={() => handleDelete(document.id)}
                          >
                            {deletingId === document.id ? (
                              <Spinner animation="border" size="sm" />
                            ) : (
                              'Delete'
                            )}
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
              {totalPages > 1 && (
                <Pagination className="mb-0">
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <Pagination.Item
                      key={idx}
                      active={idx === page}
                      onClick={() => loadDocuments(idx)}
                    >
                      {idx + 1}
                    </Pagination.Item>
                  ))}
                </Pagination>
              )}
            </>
          )}
        </Card.Body>
      </Card>
    </div>
  )
}

export default DocumentsPage
