import { setupServer } from 'msw/node'
import { publicCompany } from './handlers'

/**
 * Fake backend for tests. Every page loads the company's brand, so that handler is always on;
 * each test adds the rest with server.use(...).
 */
export const server = setupServer(publicCompany)
