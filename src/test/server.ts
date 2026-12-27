import { setupServer } from 'msw/node'
import { companyServices, publicCompany, setupSteps } from './handlers'

/**
 * Fake backend for tests. Every page loads the company's brand, and every page of the panel its services, so those handlers are always on;
 * each test adds the rest with server.use(...).
 */
export const server = setupServer(publicCompany, companyServices, setupSteps())
