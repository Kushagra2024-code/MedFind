import { describe, it, expect } from 'vitest';
import { BasketOptimizeMode } from '@medifind/shared';
import { solveBasketOptimization, SolverCandidateQuote } from '../src/modules/basket/basket.solver.js';

function makeQuote(
  overrides: Partial<SolverCandidateQuote> & {
    medicineId: string;
    pharmacyId: string;
    totalCostPaise: number;
  }
): SolverCandidateQuote {
  return {
    brandName: overrides.medicineId,
    genericLabel: 'Test Salt 500mg',
    isPmbjp: true,
    isGeneric: true,
    equivalenceTier: 'A',
    reasons: [],
    packSize: 10,
    packsRequired: 1,
    unitPackPricePaise: overrides.totalCostPaise,
    pharmacyName: overrides.pharmacyId,
    distanceMeters: 1000,
    stockStatus: 'IN_STOCK',
    ...overrides,
  };
}

describe('Smart Medicine Basket Optimization Solver', () => {
  it('MIN_COST splits across pharmacies to achieve lowest total rupee cost', () => {
    const quotes: SolverCandidateQuote[][] = [
      [
        makeQuote({ medicineId: 'm1', pharmacyId: 'p1', totalCostPaise: 5000 }),
        makeQuote({ medicineId: 'm1', pharmacyId: 'p2', totalCostPaise: 12000 }),
      ],
      [
        makeQuote({ medicineId: 'm2', pharmacyId: 'p1', totalCostPaise: 14000 }),
        makeQuote({ medicineId: 'm2', pharmacyId: 'p2', totalCostPaise: 6000 }),
      ],
    ];

    const res = solveBasketOptimization(2, quotes, BasketOptimizeMode.MIN_COST);
    expect(res.assignments.get(0)?.pharmacyId).toBe('p1');
    expect(res.assignments.get(1)?.pharmacyId).toBe('p2');
    expect(res.selectedPharmacyIds).toHaveLength(2);
  });

  it('SINGLE_PHARMACY picks one store maximizing coverage and minimizing cost', () => {
    const quotes: SolverCandidateQuote[][] = [
      [
        makeQuote({ medicineId: 'm1', pharmacyId: 'p1', totalCostPaise: 5000 }),
        makeQuote({ medicineId: 'm1', pharmacyId: 'p2', totalCostPaise: 8000 }),
      ],
      [
        makeQuote({ medicineId: 'm2', pharmacyId: 'p2', totalCostPaise: 6000 }),
      ],
    ];

    const res = solveBasketOptimization(2, quotes, BasketOptimizeMode.SINGLE_PHARMACY);
    expect(res.selectedPharmacyIds).toEqual(['p2']);
    expect(res.assignments.size).toBe(2);
    expect(res.assignments.get(0)?.pharmacyId).toBe('p2');
    expect(res.assignments.get(1)?.pharmacyId).toBe('p2');
  });

  it('BALANCED consolidates to 1 stop when splitting saves less than ₹25 trip penalty', () => {
    const quotes: SolverCandidateQuote[][] = [
      [
        makeQuote({ medicineId: 'm1', pharmacyId: 'p1', totalCostPaise: 4000, distanceMeters: 500 }),
        makeQuote({ medicineId: 'm1', pharmacyId: 'p2', totalCostPaise: 5000, distanceMeters: 500 }),
      ],
      [
        makeQuote({ medicineId: 'm2', pharmacyId: 'p2', totalCostPaise: 5000, distanceMeters: 500 }),
      ],
    ];

    const res = solveBasketOptimization(2, quotes, BasketOptimizeMode.BALANCED);
    // Saving ₹10 by adding a second stop is outweighed by ₹25 stop penalty -> stays at p2
    expect(res.selectedPharmacyIds).toEqual(['p2']);
    expect(res.assignments.size).toBe(2);
  });

  it('BALANCED splits across 2 stops when savings clearly outweigh trip penalty', () => {
    const quotes: SolverCandidateQuote[][] = [
      [
        makeQuote({ medicineId: 'm1', pharmacyId: 'p1', totalCostPaise: 1000, distanceMeters: 500 }),
        makeQuote({ medicineId: 'm1', pharmacyId: 'p2', totalCostPaise: 12000, distanceMeters: 500 }),
      ],
      [
        makeQuote({ medicineId: 'm2', pharmacyId: 'p2', totalCostPaise: 2000, distanceMeters: 500 }),
      ],
    ];

    const res = solveBasketOptimization(2, quotes, BasketOptimizeMode.BALANCED);
    // Saving ₹110 easily beats ₹25 trip penalty -> picks p1 + p2
    expect(res.selectedPharmacyIds).toHaveLength(2);
  });

  it('prefers EXACT / Tier A over Tier B when costs tie', () => {
    const quotes: SolverCandidateQuote[][] = [
      [
        makeQuote({ medicineId: 'm1-b', pharmacyId: 'p1', totalCostPaise: 5000, equivalenceTier: 'B' }),
        makeQuote({ medicineId: 'm1-a', pharmacyId: 'p1', totalCostPaise: 5000, equivalenceTier: 'A' }),
      ],
    ];

    const res = solveBasketOptimization(1, quotes, BasketOptimizeMode.BALANCED);
    expect(res.assignments.get(0)?.medicineId).toBe('m1-a');
    expect(res.assignments.get(0)?.equivalenceTier).toBe('A');
  });
});
