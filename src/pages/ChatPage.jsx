import { useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, Form, Spinner } from 'react-bootstrap'
import { chat, getChatHistory } from '../api'

const ChatPage = () => {
  const [messages, setMessages] = useState([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const loadHistory = async () => {
      setError('')
      setLoadingHistory(true)
      try {
        const data = await getChatHistory(0)
        const historyMessages = (data.content || [])
          .slice()
          .reverse()
          .flatMap((item) => [
            {
              id: `${item.id}-q`,
              role: 'user',
              content: item.query,
              createdAt: item.createdAt,
            },
            {
              id: `${item.id}-a`,
              role: 'assistant',
              content: item.answer,
              sources: [],
              createdAt: item.createdAt,
            },
          ])
        setMessages(historyMessages)
      } catch (err) {
        setError(err.message || 'Failed to load chat history')
      } finally {
        setLoadingHistory(false)
      }
    }

    loadHistory()
  }, [])

  const sendingPlaceholder = useMemo(
    () => ({ id: 'sending', role: 'assistant', content: 'Thinking...' }),
    [],
  )

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed || sending) {
      return
    }

    const userMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }

    setError('')
    setSending(true)
    setMessages((prev) => [...prev, userMessage, sendingPlaceholder])
    setQuery('')

    try {
      const response = await chat(trimmed)
      const aiMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response.answer,
        sources: response.sources || [],
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev.filter((msg) => msg.id !== 'sending'), aiMessage])
    } catch (err) {
      setMessages((prev) => prev.filter((msg) => msg.id !== 'sending'))
      setError(err.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <h1 className="h3 mb-4">Chat</h1>
      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="chat-shell shadow-sm">
        <Card.Body className="chat-body">
          {loadingHistory ? (
            <div className="text-center py-4">
              <Spinner animation="border" />
            </div>
          ) : messages.length === 0 ? (
            <p className="text-muted mb-0">Ask a question to start a conversation.</p>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`chat-message ${
                  message.role === 'user' ? 'chat-message-user' : 'chat-message-assistant'
                }`}
              >
                <div className="chat-meta">{message.role === 'user' ? 'You' : 'Assistant'}</div>
                <div>{message.content}</div>
                {message.role === 'assistant' && message.sources?.length > 0 && (
                  <div className="mt-2 d-flex flex-wrap gap-1">
                    {message.sources.map((source, index) => (
                      source.startsWith('http') ? (
                        <Badge
                          key={`${message.id}-src-${index}`}
                          bg="secondary"
                          as="a"
                          href={source}
                          target="_blank"
                          className="source-badge"
                        >
                          source {index + 1}
                        </Badge>
                      ) : (
                        <Badge key={`${message.id}-src-${index}`} bg="secondary">
                          {source}
                        </Badge>
                      )
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </Card.Body>
        <Card.Footer>
          <Form onSubmit={handleSubmit} className="d-flex gap-2">
            <Form.Control
              placeholder="Ask a question about your documents..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            // TODO Maybe a reset button
            <Button type="submit" disabled={sending}>
              {sending ? <Spinner animation="border" size="sm" /> : 'Send'}
            </Button>
          </Form>
        </Card.Footer>
      </Card>
    </div>
  )
}


export default ChatPage
