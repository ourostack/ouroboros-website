import assert from 'node:assert/strict'
import test from 'node:test'

import { getModelReviewClaims } from '../src/lib/model-review-claims.mjs'

test('leads with unanimous frontier-model preference while retaining the panel counts', () => {
  assert.deepEqual(
    getModelReviewClaims({
      summary: { winner: 'Ouroboros', totalReviews: 4, verdicts: { Ouroboros: 4 } },
      reviews: [{}, {}, {}, {}],
    }),
    {
      winner: 'Ouroboros',
      totalReviews: 4,
      winnerCount: 4,
      allChose: true,
      claim: 'all four frontier models in our open review chose Ouroboros',
      claimSentence: 'Asked independently from one another, all four frontier models in our open review chose Ouroboros.',
      shortClaim: 'All four frontier models in our open review chose Ouroboros.',
      heroLead: 'All four frontier models in our open review chose',
    },
  )
})

test('retains review-derived counts when summary metadata is absent', () => {
  const claims = getModelReviewClaims({ reviews: [{}, {}, {}] })

  assert.equal(claims.winner, 'Ouroboros')
  assert.equal(claims.totalReviews, 3)
  assert.equal(claims.winnerCount, 3)
  assert.equal(claims.allChose, true)
  assert.equal(claims.shortClaim, 'All three frontier models in our open review chose Ouroboros.')
})

test('reports a split verdict with the tested denominator', () => {
  const claims = getModelReviewClaims({
    summary: { winner: 'Pi', totalReviews: 4, verdicts: { Pi: 3, Ouroboros: 1 } },
    reviews: [{}, {}, {}, {}],
  })

  assert.equal(claims.claim, '3 of 4 frontier models in our open review chose Pi')
  assert.equal(claims.shortClaim, '3 of 4 models in our open review chose Pi.')
  assert.equal(claims.heroLead, '3 of 4 models in our open review chose')
})
