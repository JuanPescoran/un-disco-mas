import * as fc from 'fast-check'

export const discosArbitrarios = fc.uniqueArray(
  fc.record({ peso: fc.constantFrom(0.25, 0.5, 1.25, 2.5, 5, 10, 15, 20, 25), pares: fc.integer({ min: 1, max: 3 }) }),
  { selector: (d) => d.peso, maxLength: 5 },
)
