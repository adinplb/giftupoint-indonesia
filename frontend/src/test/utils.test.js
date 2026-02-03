/**
 * Tests for utility functions and formatters
 */
import { describe, it, expect } from 'vitest';
import { formatCurrency } from './utils';


describe('Currency Formatting', () => {
  it('should format IDR currency correctly', () => {
    const result = formatCurrency(100000);
    
    expect(result).toContain('100');
    expect(result).toContain('000');
  });

  it('should handle zero', () => {
    const result = formatCurrency(0);
    expect(result).toContain('0');
  });

  it('should handle large amounts', () => {
    const result = formatCurrency(1000000000);
    expect(result).toBeTruthy();
  });
});


describe('Date Formatting', () => {
  it('should parse ISO date strings', () => {
    const isoString = '2024-01-15T10:30:00Z';
    const date = new Date(isoString);
    
    expect(date instanceof Date).toBe(true);
    expect(date.getFullYear()).toBe(2024);
    expect(date.getMonth()).toBe(0); // January is 0
    expect(date.getDate()).toBe(15);
  });

  it('should format date for Indonesian locale', () => {
    const date = new Date('2024-01-15');
    const formatted = date.toLocaleDateString('id-ID');
    
    expect(formatted).toBeTruthy();
  });

  it('should format datetime for display', () => {
    const date = new Date('2024-01-15T10:30:00');
    const formatted = date.toLocaleString('id-ID');
    
    expect(formatted).toContain('2024');
  });
});


describe('String Truncation', () => {
  function truncateText(text, maxLength = 12) {
    if (!text) return 'N/A';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }

  it('should not truncate short text', () => {
    expect(truncateText('Short')).toBe('Short');
    expect(truncateText('Exact12Chars')).toBe('Exact12Chars');
  });

  it('should truncate long text', () => {
    const result = truncateText('This is a very long text that should be truncated');
    expect(result.length).toBe(15); // 12 + '...'
    expect(result.endsWith('...')).toBe(true);
  });

  it('should handle null/undefined', () => {
    expect(truncateText(null)).toBe('N/A');
    expect(truncateText(undefined)).toBe('N/A');
    expect(truncateText('')).toBe('N/A');
  });

  it('should respect custom max length', () => {
    const result = truncateText('Hello World', 5);
    expect(result).toBe('Hello...');
  });
});


describe('Data Transformation', () => {
  it('should transform customer data for display', () => {
    const apiCustomer = {
      customer_id: 'cust_123',
      whatsapp_number: '6281234567890',
      full_name: 'John Doe',
      memberships: [{
        store_id: 'store_123',
        total_points: 50,
        total_transactions: 5
      }]
    };

    // Transform for cashier dashboard
    const displayCustomer = {
      id: apiCustomer.customer_id,
      name: apiCustomer.full_name,
      whatsapp: apiCustomer.whatsapp_number,
      totalPoints: apiCustomer.memberships[0]?.total_points || 0,
      totalVisits: apiCustomer.memberships[0]?.total_transactions || 0
    };

    expect(displayCustomer.id).toBe('cust_123');
    expect(displayCustomer.name).toBe('John Doe');
    expect(displayCustomer.totalPoints).toBe(50);
  });

  it('should handle missing membership data', () => {
    const apiCustomer = {
      customer_id: 'cust_456',
      full_name: 'Jane Doe',
      memberships: []
    };

    const totalPoints = apiCustomer.memberships[0]?.total_points || 0;
    expect(totalPoints).toBe(0);
  });
});


describe('Input Sanitization', () => {
  function sanitizeInput(input) {
    if (!input) return '';
    return input.trim().replace(/\s+/g, ' ');
  }

  it('should trim whitespace', () => {
    expect(sanitizeInput('  hello  ')).toBe('hello');
  });

  it('should collapse multiple spaces', () => {
    expect(sanitizeInput('hello    world')).toBe('hello world');
  });

  it('should handle empty input', () => {
    expect(sanitizeInput('')).toBe('');
    expect(sanitizeInput(null)).toBe('');
    expect(sanitizeInput(undefined)).toBe('');
  });
});


describe('Points Display', () => {
  function formatPoints(points) {
    if (points >= 1000) {
      return `${(points / 1000).toFixed(1)}K`;
    }
    return points.toString();
  }

  it('should display small numbers as-is', () => {
    expect(formatPoints(0)).toBe('0');
    expect(formatPoints(100)).toBe('100');
    expect(formatPoints(999)).toBe('999');
  });

  it('should format thousands with K suffix', () => {
    expect(formatPoints(1000)).toBe('1.0K');
    expect(formatPoints(1500)).toBe('1.5K');
    expect(formatPoints(10000)).toBe('10.0K');
  });
});


describe('Transaction Description Generator', () => {
  function generateDescription(type, amount, rewardName) {
    switch (type) {
      case 'earn':
        return `Purchase: Rp ${amount.toLocaleString('id-ID')}`;
      case 'redeem':
        return `Redeemed: ${rewardName}`;
      case 'adjust':
        return `Manual adjustment`;
      default:
        return 'Transaction';
    }
  }

  it('should generate earn description', () => {
    const desc = generateDescription('earn', 100000);
    expect(desc).toContain('Purchase');
    expect(desc).toContain('100');
  });

  it('should generate redeem description', () => {
    const desc = generateDescription('redeem', 0, 'Free Coffee');
    expect(desc).toContain('Redeemed');
    expect(desc).toContain('Free Coffee');
  });

  it('should handle unknown type', () => {
    const desc = generateDescription('unknown', 0);
    expect(desc).toBe('Transaction');
  });
});


describe('Tier Badge Colors', () => {
  function getTierColor(tier) {
    const colors = {
      BRONZE: 'bg-amber-600',
      SILVER: 'bg-gray-400',
      GOLD: 'bg-yellow-500',
      PLATINUM: 'bg-purple-600'
    };
    return colors[tier] || 'bg-gray-500';
  }

  it('should return correct color for each tier', () => {
    expect(getTierColor('BRONZE')).toBe('bg-amber-600');
    expect(getTierColor('SILVER')).toBe('bg-gray-400');
    expect(getTierColor('GOLD')).toBe('bg-yellow-500');
    expect(getTierColor('PLATINUM')).toBe('bg-purple-600');
  });

  it('should return default for unknown tier', () => {
    expect(getTierColor('DIAMOND')).toBe('bg-gray-500');
    expect(getTierColor('')).toBe('bg-gray-500');
  });
});
