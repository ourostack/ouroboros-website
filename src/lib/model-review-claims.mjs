const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

// The claim names the review it comes from, never frontier models in general.
export function getModelReviewClaims(modelReviews) {
  const winner = modelReviews.summary?.winner ?? 'Ouroboros'
  const totalReviews = modelReviews.summary?.totalReviews ?? modelReviews.reviews.length
  const winnerCount = modelReviews.summary?.verdicts?.[winner] ?? totalReviews
  const allChose = winnerCount === totalReviews
  const all = `all ${WORDS[totalReviews] ?? totalReviews} frontier models in our open review chose ${winner}`
  const claim = allChose
    ? all
    : `${winnerCount} of ${totalReviews} frontier models in our open review chose ${winner}`
  const testedClaim = allChose
    ? `A${all.slice(1)}.`
    : `${winnerCount} of ${totalReviews} models in our open review chose ${winner}.`

  return {
    winner,
    totalReviews,
    winnerCount,
    allChose,
    claim,
    claimSentence: `Asked independently from one another, ${claim}.`,
    shortClaim: testedClaim,
    heroLead: testedClaim.slice(0, -`${winner}.`.length).trim(),
  }
}
