/**
 * Jest Setup File
 * 
 * This file runs before each test and sets up the testing environment.
 * We import @testing-library/jest-dom to add custom Jest matchers like:
 * - toBeInTheDocument()
 * - toHaveClass()
 * - toHaveTextContent()
 * 
 * This file is referenced in jest.config.ts under setupFilesAfterEnv.
 */
import '@testing-library/jest-dom'
