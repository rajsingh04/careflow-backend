import { ApiError } from '../utils/ApiError.js'

export function notFound(request, _response, next) {
  next(new ApiError(404, `Route ${request.method} ${request.path} not found.`))
}

export function errorHandler(error, _request, response, _next) {
  void _next
  if (error instanceof ApiError) return response.status(error.status).json({ error: error.message })
  if (error.code === 11000) return response.status(409).json({ error: 'This appointment slot or record is already in use.' })
  if (error.name === 'ValidationError' || error.name === 'CastError') return response.status(400).json({ error: 'Invalid request data.' })
  if (error.type === 'entity.parse.failed') return response.status(400).json({ error: 'Invalid JSON request body.' })
  console.error(error)
  response.status(500).json({ error: 'Something went wrong. Please try again.' })
}
