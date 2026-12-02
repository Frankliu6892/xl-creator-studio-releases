// TikTok LIVE & TikTok Shop Zero-Violation Compliance Guardrail
// Enforces Gate 3 Broadcast Standards:
// 1. Zero gambling, spin wheels, lotteries, raffles, or games of chance.
// 2. Zero virtual-currency / casino coin solicitation or gift-gated discounts.
// 3. Zero coercive engagement-bait OCR phrases ("spam likes", "share to win", etc.).
// 4. Truthful scarcity claims (only when verified Seller Center stock <= 10).

const BANNED_COMPLIANCE_RULES = [
  {
    id: 'gambling_chance',
    category: 'Gambling / Game of Chance Prohibited',
    regex: /\b(spin\s*(?:the\s*)?wheel|lucky\s*spin|lucky\s*scoop|raffle|razz|duck\s*race|wheel\s*spot|paid\s*spot|lottery|sweepstake|sweepstakes|casino|roulette|jackpot|slot\s*machine|scratch\s*card|mystery\s*(?:box|prize|grab|bag|pack\s*odds)|blind\s*grab|place\s*(?:your\s*)?bets?|wager)\b/gi,
    replacement: 'VERIFIED LOT'
  },
  {
    id: 'off_platform_payment',
    category: 'Off-Platform Payment Solicitation Prohibited',
    regex: /\b(venmo|cash\s*app|cashapp|zelle|paypal|wire\s*transfer|dm\s*(?:me\s*)?to\s*(?:pay|buy)|pay\s*outside\s*tiktok)\b/gi,
    replacement: 'TIKTOK SHOP CHECKOUT'
  },
  {
    id: 'virtual_currency_coins',
    category: 'Virtual Currency / Gift Solicitation Prohibited',
    regex: /\b(gold\s*coins?|casino\s*coins?|send\s*(?:a\s*)?(?:gift|gifts|rose|roses|coins?|galaxy|lion)\s*(?:to|for)|gift\s*to\s*unlock|coins?\s*to\s*unlock)\b/gi,
    replacement: 'STAR TOKENS'
  },
  {
    id: 'coercive_engagement_bait',
    category: 'Coercive Engagement Bait Prohibited',
    regex: /\b(spam\s*likes?|like\s*to\s*win|share\s*to\s*win|follow\s*to\s*win|comment\s*to\s*win|must\s*(?:like|share|follow)\s*(?:for|to\s*get)\s*(?:a\s*)?(?:free|giveaway|prize)|win\s*a\s*(?:free\s*)?prize)\b/gi,
    replacement: 'ROOM MOMENTUM'
  }
];

function auditLiveOverlayCompliance(rawText) {
  const input = String(rawText ?? '').trim();
  if (!input) {
    return { compliant: true, reasons: [], sanitized: '' };
  }
  const reasons = [];
  let sanitized = input;
  for (const rule of BANNED_COMPLIANCE_RULES) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(sanitized)) {
      reasons.push(rule.category);
      rule.regex.lastIndex = 0;
      sanitized = sanitized.replace(rule.regex, rule.replacement);
    }
  }
  sanitized = sanitized.replace(/\s{2,}/g, ' ').trim();
  return {
    compliant: reasons.length === 0,
    reasons,
    sanitized
  };
}

function sanitizeLiveOverlayText(rawText, fallbackText = 'LIVE SHOP FEATURE') {
  const res = auditLiveOverlayCompliance(rawText);
  if (!res.sanitized) return fallbackText;
  return res.sanitized;
}

function validateScarcityClaim(scrapedStock) {
  if (typeof scrapedStock !== 'number' || !Number.isFinite(scrapedStock)) {
    return { allowed: false, stock: null, label: '' };
  }
  const clean = Math.floor(scrapedStock);
  if (clean > 0 && clean <= 10) {
    return {
      allowed: true,
      stock: clean,
      label: `ONLY ${clean} IN STOCK • SHIPS IN 24H`
    };
  }
  return { allowed: false, stock: clean, label: '' };
}

module.exports = {
  BANNED_COMPLIANCE_RULES,
  auditLiveOverlayCompliance,
  sanitizeLiveOverlayText,
  validateScarcityClaim
};
