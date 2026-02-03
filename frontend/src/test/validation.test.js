/**
 * Tests for phone number formatting and validation
 */
import { describe, it, expect } from 'vitest';
import { generatePhoneNumber, formatPhoneDisplay, calculatePoints, calculateTier } from './utils';


describe('Phone Number Validation', () => {
  const phonePattern = /^62[0-9]{9,12}$/;

  describe('valid Indonesian phone numbers', () => {
    it('should accept standard format 6281234567890', () => {
      expect(phonePattern.test('6281234567890')).toBe(true);
    });

    it('should accept 11 digits after 62', () => {
      expect(phonePattern.test('628123456789')).toBe(true);
    });

    it('should accept 12 digits after 62', () => {
      expect(phonePattern.test('62812345678901')).toBe(true);
    });

    it('should accept various operator prefixes', () => {
      const validPrefixes = ['6281', '6282', '6283', '6285', '6287', '6288', '6289'];
      validPrefixes.forEach(prefix => {
        const number = prefix + '12345678';
        expect(phonePattern.test(number)).toBe(true);
      });
    });
  });

  describe('invalid phone number formats', () => {
    it('should reject numbers starting with 0', () => {
      expect(phonePattern.test('081234567890')).toBe(false);
    });

    it('should reject numbers without 62 prefix', () => {
      expect(phonePattern.test('82299852256')).toBe(false);
    });

    it('should reject numbers that are too short', () => {
      expect(phonePattern.test('6212345678')).toBe(false);
    });

    it('should reject numbers that are too long', () => {
      expect(phonePattern.test('6281234567890123')).toBe(false);
    });

    it('should reject numbers with + prefix', () => {
      expect(phonePattern.test('+6281234567890')).toBe(false);
    });

    it('should reject numbers with dashes', () => {
      expect(phonePattern.test('62-812-345-6789')).toBe(false);
    });

    it('should reject numbers with spaces', () => {
      expect(phonePattern.test('62 812 345 6789')).toBe(false);
    });

    it('should reject empty string', () => {
      expect(phonePattern.test('')).toBe(false);
    });
  });
});


describe('Phone Number Formatting', () => {
  /**
   * Mimics the formatPhoneNumber function from MainHub.jsx
   */
  function formatPhoneNumber(input) {
    let digits = input.replace(/\D/g, '');
    
    if (digits.startsWith('0')) {
      digits = '62' + digits.slice(1);
    } else if (!digits.startsWith('62')) {
      digits = '62' + digits;
    }
    
    return digits;
  }

  it('should add 62 prefix to raw number', () => {
    expect(formatPhoneNumber('812345678901')).toBe('62812345678901');
  });

  it('should replace 0 prefix with 62', () => {
    expect(formatPhoneNumber('0812345678901')).toBe('62812345678901');
  });

  it('should keep existing 62 prefix', () => {
    expect(formatPhoneNumber('62812345678901')).toBe('62812345678901');
  });

  it('should strip non-digit characters', () => {
    expect(formatPhoneNumber('081-234-567-8901')).toBe('62812345678901');
    expect(formatPhoneNumber('081 234 567 8901')).toBe('62812345678901');
    expect(formatPhoneNumber('+62 812 345 6789')).toBe('628123456789');
  });

  it('should handle edge cases', () => {
    expect(formatPhoneNumber('')).toBe('62');
    expect(formatPhoneNumber('0')).toBe('62');
    expect(formatPhoneNumber('62')).toBe('62');
  });
});


describe('Phone Display Formatting', () => {
  it('should format for display with +62 prefix', () => {
    const result = formatPhoneDisplay('6281234567890');
    expect(result).toBe('+62 81234567890');
  });

  it('should handle empty input', () => {
    expect(formatPhoneDisplay('')).toBe('');
    expect(formatPhoneDisplay(null)).toBe('');
  });
});


describe('Points Calculation', () => {
  describe('standard rule (1 point per 10,000 IDR)', () => {
    it('should calculate 0 points for amounts under 10,000', () => {
      expect(calculatePoints(0)).toBe(0);
      expect(calculatePoints(5000)).toBe(0);
      expect(calculatePoints(9999)).toBe(0);
    });

    it('should calculate correct points for exact amounts', () => {
      expect(calculatePoints(10000)).toBe(1);
      expect(calculatePoints(20000)).toBe(2);
      expect(calculatePoints(100000)).toBe(10);
    });

    it('should floor partial points', () => {
      expect(calculatePoints(15000)).toBe(1);
      expect(calculatePoints(25000)).toBe(2);
      expect(calculatePoints(99999)).toBe(9);
    });
  });

  describe('custom point rules', () => {
    it('should calculate with 5,000 ratio', () => {
      expect(calculatePoints(50000, 5000)).toBe(10);
      expect(calculatePoints(25000, 5000)).toBe(5);
    });

    it('should calculate with 20,000 ratio', () => {
      expect(calculatePoints(100000, 20000)).toBe(5);
      expect(calculatePoints(50000, 20000)).toBe(2);
    });
  });
});


describe('Tier Calculation', () => {
  it('should return BRONZE for 0-99 points', () => {
    expect(calculateTier(0)).toBe('BRONZE');
    expect(calculateTier(50)).toBe('BRONZE');
    expect(calculateTier(99)).toBe('BRONZE');
  });

  it('should return SILVER for 100-499 points', () => {
    expect(calculateTier(100)).toBe('SILVER');
    expect(calculateTier(250)).toBe('SILVER');
    expect(calculateTier(499)).toBe('SILVER');
  });

  it('should return GOLD for 500-999 points', () => {
    expect(calculateTier(500)).toBe('GOLD');
    expect(calculateTier(750)).toBe('GOLD');
    expect(calculateTier(999)).toBe('GOLD');
  });

  it('should return PLATINUM for 1000+ points', () => {
    expect(calculateTier(1000)).toBe('PLATINUM');
    expect(calculateTier(5000)).toBe('PLATINUM');
    expect(calculateTier(10000)).toBe('PLATINUM');
  });
});


describe('Helper: generatePhoneNumber', () => {
  it('should generate valid phone numbers', () => {
    const phonePattern = /^62[0-9]{9,12}$/;
    
    for (let i = 0; i < 10; i++) {
      const phone = generatePhoneNumber();
      expect(phonePattern.test(phone)).toBe(true);
    }
  });

  it('should generate unique numbers', () => {
    const numbers = new Set();
    for (let i = 0; i < 100; i++) {
      numbers.add(generatePhoneNumber());
    }
    // Most should be unique (allow for small collision chance)
    expect(numbers.size).toBeGreaterThan(90);
  });
});
