import type { LeadApi, LeadData, LeadSource } from './types';

// Live urgency mock: numbers drift upward like real traffic would.
let liveCount = 151;
let livePercent = 84;
const liveDeadline = new Date(Date.now() + ((2 * 24 + 5) * 3600 + 40 * 60) * 1000).toISOString();

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Mock backend for the prototype. Swap for real endpoints by passing your own `LeadApi`.
 * - OTP `1111` is rejected (matches the "Wrong OTP" screen); any other code passes.
 * - Phone numbers ending in 2168 are treated as an existing lead (matches the "Existing User" screen).
 * - Phone numbers ending in 0000 fail to get an OTP; ending in 9999 fail to submit (to see the error states).
 */
export const mockApi: LeadApi = {
  async sendOtp(phone) {
    await wait(500);
    if (phone.endsWith('0000')) throw new Error('SMS gateway error');
    console.info('[mockApi] OTP sent to', phone);
  },
  async verifyOtp(_phone, code) {
    await wait(500);
    return code !== '1111';
  },
  async lookupLead(phone) {
    await wait(300);
    if (phone.endsWith('2168')) {
      return { name: 'Himanshu Potdar', email: 'himanshu@upgrad.com', qualification: 'Graduate' };
    }
    return null;
  },
  async getUrgency(type) {
    await wait(400);
    if (type === 'social-proof') return { count: (liveCount += Math.floor(Math.random() * 3)) };
    if (type === 'seats') {
      livePercent = Math.min(99, livePercent + (Math.random() < 0.35 ? 1 : 0));
      return { percent: livePercent, batch: 'October Batch' };
    }
    return { deadline: liveDeadline };
  },
  async submitLead(lead: LeadData, source: LeadSource) {
    await wait(800);
    if (lead.phone.endsWith('9999')) throw new Error('CRM unavailable');
    console.info('[mockApi] lead submitted', lead, source);
  },
};
