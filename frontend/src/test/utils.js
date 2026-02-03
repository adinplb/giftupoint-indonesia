/**
 * Test utilities and mock data for frontend tests
 */
import { vi } from 'vitest';

// ============= MOCK DATA =============

export const mockUser = {
  id: 'user_test123',
  email: 'owner@test.com',
  full_name: 'Test Owner',
  role: 'owner',
  whatsapp_number: '6281234567890',
  is_active: true,
  email_verified: true,
  business_name: 'Test Coffee Shop',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

export const mockCashier = {
  id: 'user_cashier123',
  email: 'cashier@test.com',
  full_name: 'Test Cashier',
  role: 'cashier',
  whatsapp_number: '6289876543210',
  is_active: true,
  owner_id: 'user_test123',
  store_id: 'store_test123',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

export const mockStore = {
  id: 'store_test123',
  store_id: 'store_test123',
  name: 'Test Coffee Shop',
  address: '123 Test Street',
  phone_number: '6281234567890',
  owner_id: 'user_test123',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

export const mockCustomer = {
  id: 'cust_test123',
  customer_id: 'cust_test123',
  whatsapp_number: '6281111111111',
  full_name: 'Test Customer',
  email: 'customer@test.com',
  total_points: 50,
  tier: 'BRONZE',
  total_visits: 5,
  total_spent: 500000,
  memberships: [{
    store_id: 'store_test123',
    owner_id: 'user_test123',
    full_name: 'Test Customer',
    total_points: 50,
    total_transactions: 5,
    joined_at: '2024-01-01T00:00:00Z',
  }],
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

export const mockTransaction = {
  id: 'txn_test123',
  transaction_id: 'txn_test123',
  customer_id: 'cust_test123',
  store_id: 'store_test123',
  owner_id: 'user_test123',
  transaction_amount: 100000,
  points_earned: 10,
  transaction_type: 'earn',
  description: 'Test purchase',
  created_at: '2024-01-15T10:30:00Z',
};

export const mockReward = {
  id: 'reward_test123',
  reward_id: 'reward_test123',
  name: 'Free Coffee',
  description: 'Get a free regular coffee',
  points_required: 50,
  store_id: 'store_test123',
  owner_id: 'user_test123',
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

// ============= HELPER FUNCTIONS =============

/**
 * Generate a valid Indonesian phone number
 */
export function generatePhoneNumber() {
  const digits = Math.floor(Math.random() * 900000000) + 100000000;
  return `628${digits}`;
}

/**
 * Format phone number to display format
 */
export function formatPhoneDisplay(phone) {
  if (!phone) return '';
  // Remove 62 prefix for display
  const withoutPrefix = phone.replace(/^62/, '');
  return `+62 ${withoutPrefix}`;
}

/**
 * Calculate points from transaction amount
 */
export function calculatePoints(amount, ratio = 10000) {
  return Math.floor(amount / ratio);
}

/**
 * Calculate tier from points
 */
export function calculateTier(points) {
  if (points >= 1000) return 'PLATINUM';
  if (points >= 500) return 'GOLD';
  if (points >= 100) return 'SILVER';
  return 'BRONZE';
}

/**
 * Format currency (IDR)
 */
export function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

// ============= MOCK FUNCTIONS =============

/**
 * Create mock API response
 */
export function createMockResponse(data, status = 200) {
  return {
    data,
    status,
    statusText: 'OK',
    headers: {},
    config: {},
  };
}

/**
 * Create mock API error
 */
export function createMockError(message, status = 400) {
  const error = new Error(message);
  error.response = {
    data: { detail: message },
    status,
    statusText: status === 400 ? 'Bad Request' : 'Error',
  };
  return error;
}

// ============= RENDER HELPERS =============

import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';

/**
 * Render component with router context
 */
export function renderWithRouter(ui, { route = '/' } = {}) {
  window.history.pushState({}, 'Test page', route);
  
  return {
    ...render(ui, { wrapper: BrowserRouter }),
  };
}

/**
 * Wait for async operations
 */
export async function waitForAsync(ms = 0) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
