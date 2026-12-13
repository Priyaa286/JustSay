const prisma = require('../config/prisma');

const getAllCustomers = async () => {
  return await prisma.customer.findMany({
    orderBy: { name: 'asc' }
  });
};

const getCustomerById = async (id) => {
  const customer = await prisma.customer.findUnique({
    where: { id }
  });

  if (!customer) {
    const error = new Error(`Customer with ID ${id} not found`);
    error.statusCode = 404;
    throw error;
  }

  return customer;
};

const createCustomer = async (data) => {
  const { name, nickname } = data;

  // Duplicate protection (deterministic case-insensitive check)
  const allCustomers = await prisma.customer.findMany();
  const nameNorm = name.trim().replace(/\s+/g, ' ').toLowerCase();
  const nicknameNorm = nickname ? nickname.trim().replace(/\s+/g, ' ').toLowerCase() : null;

  const duplicates = allCustomers.filter((c) => {
    const cNameNorm = c.name.trim().replace(/\s+/g, ' ').toLowerCase();
    const cNickNorm = c.nickname ? c.nickname.trim().replace(/\s+/g, ' ').toLowerCase() : null;
    
    return (
      cNameNorm === nameNorm ||
      (nicknameNorm && cNickNorm === nicknameNorm) ||
      (nicknameNorm && cNameNorm === nicknameNorm) ||
      (cNickNorm && cNickNorm === nameNorm)
    );
  });

  if (duplicates.length > 0) {
    const names = duplicates.map((d) => d.name).join(', ');
    const err = new Error(`Customer already exists: ${names}`);
    err.statusCode = 409;
    throw err;
  }

  return await prisma.customer.create({
    data: {
      name,
      nickname: nickname || null,
      balance: 0 // Balance strictly starts at 0
    }
  });
};

const normalizeName = (str) => str.trim().replace(/\s+/g, ' ').toLowerCase();

const collapseRepeatedChars = (str) => str.replace(/([a-z])\1+/g, '$1');

const levenshtein = (a, b) => {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
};

const isConservativeFuzzyMatch = (candidate, target) => {
  if (!candidate || !target) return false;
  if (collapseRepeatedChars(candidate) === collapseRepeatedChars(target)) return true;
  if (target.length < 4) return false;
  const maxDist = target.length >= 6 ? 2 : 1;
  return levenshtein(candidate, target) <= maxDist;
};

const maskPhone = (phone) => {
  if (!phone || phone.length < 4) return null;
  return `******${phone.slice(-4)}`;
};

const formatCandidate = (c) => ({
  id: c.id,
  name: c.name,
  nickname: c.nickname,
  maskedPhone: maskPhone(c.normalizedPhoneNumber || c.phoneNumber),
  balancePaise: c.balance,
  balanceRupees: c.balance / 100
});

/**
 * Structured customer resolution returning:
 * - EXISTING_CUSTOMER
 * - MULTIPLE_MATCHES
 * - NEW_CUSTOMER
 * - NEEDS_CLARIFICATION
 */
const resolveCustomerCandidates = async (person) => {
  if (!person || typeof person !== 'string' || normalizeName(person).length === 0) {
    return {
      status: 'NEEDS_CLARIFICATION',
      reason: "I couldn't identify the customer name. Please repeat it.",
      candidates: []
    };
  }

  const normalized = normalizeName(person);
  const allCustomers = await prisma.customer.findMany();

  // Tier 1: Exact normalized match
  const exactMatches = allCustomers.filter((c) => {
    const nameNorm = normalizeName(c.name);
    const nicknameNorm = c.nickname ? normalizeName(c.nickname) : null;
    return nameNorm === normalized || nicknameNorm === normalized;
  });

  if (exactMatches.length === 1) {
    return { status: 'EXISTING_CUSTOMER', customer: exactMatches[0], matchReason: 'EXACT' };
  }
  if (exactMatches.length > 1) {
    return {
      status: 'MULTIPLE_MATCHES',
      reason: `I found ${exactMatches.length} customers named "${person}". Please select one.`,
      candidates: exactMatches.map(formatCandidate)
    };
  }

  // Tier 2: Conservative fuzzy match + partial token match (e.g. "Ravi" -> "S. Ravi", "Ravi Kumar")
  const fuzzyOrPartial = allCustomers.filter((c) => {
    const nameNorm = normalizeName(c.name);
    const nicknameNorm = c.nickname ? normalizeName(c.nickname) : null;
    const isFuzzy = isConservativeFuzzyMatch(nameNorm, normalized) || isConservativeFuzzyMatch(nicknameNorm, normalized);
    const isPartial = normalized.length >= 3 && (nameNorm.includes(normalized) || (nicknameNorm && nicknameNorm.includes(normalized)));
    return isFuzzy || isPartial;
  });

  if (fuzzyOrPartial.length === 1) {
    return { status: 'EXISTING_CUSTOMER', customer: fuzzyOrPartial[0], matchReason: 'FUZZY_OR_PARTIAL' };
  }
  if (fuzzyOrPartial.length > 1) {
    return {
      status: 'MULTIPLE_MATCHES',
      reason: `I found ${fuzzyOrPartial.length} customers matching "${person}". Please select one.`,
      candidates: fuzzyOrPartial.map(formatCandidate)
    };
  }

  return { status: 'NEW_CUSTOMER', candidates: [] };
};

/**
 * Resolves a customer by spoken name or nickname (backward-compatible wrapper).
 */
const resolveCustomerByName = async (person) => {
  const res = await resolveCustomerCandidates(person);
  if (res.status === 'NEEDS_CLARIFICATION') {
    const err = new Error(res.reason);
    err.statusCode = 400;
    throw err;
  }
  if (res.status === 'MULTIPLE_MATCHES') {
    const err = new Error(res.reason);
    err.statusCode = 409;
    err.code = 'CUSTOMER_AMBIGUOUS';
    err.candidates = res.candidates;
    throw err;
  }
  if (res.status === 'NEW_CUSTOMER') {
    const err = new Error(`No customer found matching "${person}". Please register the customer first.`);
    err.statusCode = 404;
    err.code = 'CUSTOMER_NOT_FOUND';
    throw err;
  }
  return res.customer;
};

module.exports = {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  resolveCustomerCandidates,
  resolveCustomerByName
};
