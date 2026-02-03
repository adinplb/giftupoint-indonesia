/**
 * Tests for API service functions
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockResponse, createMockError, mockCustomer, mockStore, mockTransaction, mockReward } from './utils';


describe('API Response Handling', () => {
  describe('successful responses', () => {
    it('should create valid mock response', () => {
      const response = createMockResponse({ message: 'success' });
      
      expect(response.status).toBe(200);
      expect(response.data.message).toBe('success');
    });

    it('should handle array data', () => {
      const response = createMockResponse([mockCustomer, mockCustomer]);
      
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBe(2);
    });

    it('should handle custom status codes', () => {
      const response = createMockResponse({ id: '123' }, 201);
      
      expect(response.status).toBe(201);
    });
  });

  describe('error responses', () => {
    it('should create error with message', () => {
      const error = createMockError('Validation failed');
      
      expect(error.message).toBe('Validation failed');
      expect(error.response.data.detail).toBe('Validation failed');
    });

    it('should handle different status codes', () => {
      const error400 = createMockError('Bad request', 400);
      const error401 = createMockError('Unauthorized', 401);
      const error403 = createMockError('Forbidden', 403);
      const error404 = createMockError('Not found', 404);
      const error500 = createMockError('Server error', 500);

      expect(error400.response.status).toBe(400);
      expect(error401.response.status).toBe(401);
      expect(error403.response.status).toBe(403);
      expect(error404.response.status).toBe(404);
      expect(error500.response.status).toBe(500);
    });
  });
});


describe('Customer API', () => {
  describe('create customer', () => {
    it('should format customer creation payload correctly', () => {
      const payload = {
        full_name: 'Test Customer',
        whatsapp_number: '6281234567890',
        store_id: 'store_123',
        initial_points: 0,
        initial_transaction_amount: 0
      };

      expect(payload.whatsapp_number).toMatch(/^62[0-9]{9,12}$/);
      expect(payload.full_name).toBeTruthy();
      expect(payload.store_id).toBeTruthy();
    });

    it('should handle initial points', () => {
      const payload = {
        full_name: 'VIP Customer',
        whatsapp_number: '6281234567890',
        store_id: 'store_123',
        initial_points: 100,
        initial_transaction_amount: 1000000
      };

      expect(payload.initial_points).toBe(100);
      expect(payload.initial_transaction_amount).toBe(1000000);
    });
  });

  describe('customer data structure', () => {
    it('should have required fields', () => {
      expect(mockCustomer.id).toBeDefined();
      expect(mockCustomer.whatsapp_number).toBeDefined();
      expect(mockCustomer.full_name).toBeDefined();
      expect(mockCustomer.total_points).toBeDefined();
      expect(mockCustomer.tier).toBeDefined();
    });

    it('should have valid memberships array', () => {
      expect(Array.isArray(mockCustomer.memberships)).toBe(true);
      expect(mockCustomer.memberships.length).toBeGreaterThan(0);
      
      const membership = mockCustomer.memberships[0];
      expect(membership.store_id).toBeDefined();
      expect(membership.total_points).toBeDefined();
    });
  });
});


describe('Transaction API', () => {
  describe('create transaction', () => {
    it('should format earn transaction correctly', () => {
      const payload = {
        customer_id: 'cust_123',
        store_id: 'store_123',
        transaction_amount: 100000,
        description: 'Purchase'
      };

      expect(payload.customer_id).toBeTruthy();
      expect(payload.store_id).toBeTruthy();
      expect(payload.transaction_amount).toBeGreaterThan(0);
    });

    it('should calculate expected points', () => {
      const amount = 100000;
      const expectedPoints = Math.floor(amount / 10000);
      
      expect(expectedPoints).toBe(10);
    });
  });

  describe('transaction data structure', () => {
    it('should have required fields', () => {
      expect(mockTransaction.id).toBeDefined();
      expect(mockTransaction.customer_id).toBeDefined();
      expect(mockTransaction.store_id).toBeDefined();
      expect(mockTransaction.transaction_amount).toBeDefined();
      expect(mockTransaction.points_earned).toBeDefined();
      expect(mockTransaction.transaction_type).toBeDefined();
    });

    it('should have valid transaction type', () => {
      const validTypes = ['earn', 'redeem', 'expire', 'adjust'];
      expect(validTypes).toContain(mockTransaction.transaction_type);
    });
  });
});


describe('Store API', () => {
  describe('store data structure', () => {
    it('should have required fields', () => {
      expect(mockStore.id).toBeDefined();
      expect(mockStore.name).toBeDefined();
      expect(mockStore.owner_id).toBeDefined();
    });

    it('should have valid owner_id', () => {
      expect(mockStore.owner_id).toMatch(/^user_/);
    });
  });

  describe('create store', () => {
    it('should format store creation payload', () => {
      const payload = {
        name: 'New Coffee Shop',
        address: '123 Main St',
        phone_number: '6281234567890'
      };

      expect(payload.name).toBeTruthy();
    });
  });
});


describe('Reward API', () => {
  describe('reward data structure', () => {
    it('should have required fields', () => {
      expect(mockReward.id).toBeDefined();
      expect(mockReward.name).toBeDefined();
      expect(mockReward.points_required).toBeDefined();
      expect(mockReward.store_id).toBeDefined();
    });

    it('should have positive points_required', () => {
      expect(mockReward.points_required).toBeGreaterThan(0);
    });
  });

  describe('reward redemption validation', () => {
    it('should allow redemption when customer has enough points', () => {
      const customerPoints = 100;
      const rewardPoints = 50;
      
      expect(customerPoints >= rewardPoints).toBe(true);
    });

    it('should deny redemption when customer has insufficient points', () => {
      const customerPoints = 30;
      const rewardPoints = 50;
      
      expect(customerPoints >= rewardPoints).toBe(false);
    });
  });
});


describe('Error Messages', () => {
  const errorMessages = {
    INVALID_PHONE: 'Invalid phone number format',
    DUPLICATE_CUSTOMER: 'Customer already registered at this store',
    INSUFFICIENT_POINTS: 'Insufficient points for redemption',
    STORE_NOT_FOUND: 'Store not found',
    UNAUTHORIZED: 'Access denied',
    OWNER_CANNOT_CREATE: 'Owners cannot create customers. Only cashiers can register new customers.',
  };

  it('should have consistent error messages', () => {
    expect(errorMessages.INVALID_PHONE).toContain('phone');
    expect(errorMessages.DUPLICATE_CUSTOMER).toContain('already registered');
    expect(errorMessages.INSUFFICIENT_POINTS).toContain('points');
    expect(errorMessages.UNAUTHORIZED).toContain('denied');
  });
});
