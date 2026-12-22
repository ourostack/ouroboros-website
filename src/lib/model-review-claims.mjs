const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

// The claim names its own round: models tested later, in the blind round, chose otherwise.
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

/** The blind round's result for Ouroboros, said wherever the claim above is a headline. */
export function getBlindRoundClaim(blind) {
  const { first } = blind.products.find((product) => product.name === 'Ouroboros')
  return `Later, with the names hidden, models picked Ouroboros first in ${first} of ${blind.sessions} sessions.`
}
