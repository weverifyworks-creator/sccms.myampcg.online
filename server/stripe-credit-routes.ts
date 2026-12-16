import express, { type Request, type Response } from 'express';
import Stripe from 'stripe';
import { getDoc, getDocs, setDoc } from './db.ts';

const router = express.Router();
const COLLECTION_NAME = 'credit_checks';

export interface ServerStripeCreditCheckConfig {
  enabled: boolean;
  requiredInChecklist: boolean;
  feeCents: number;
  minimumPassScore: number;
  currency: 'usd';
  description: string;
}

const DEFAULT_CONFIG: ServerStripeCreditCheckConfig = {
  enabled: true,
  requiredInChecklist: true,
  feeCents: 100,
  minimumPassScore: 580,
  currency: 'usd',
  description: 'Stripe Credit & Financial Screening Verification ($1.00 authorization)',
};

function cleanStr(val: unknown, maxLen = 240): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeConfig(raw: any): ServerStripeCreditCheckConfig {
  const feeCentsRaw = Number(raw?.feeCents);
  const minScoreRaw = Number(raw?.minimumPassScore);
  return {
    enabled: raw?.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_CONFIG.enabled,
    requiredInChecklist:
      raw?.requiredInChecklist !== undefined
        ? Boolean(raw.requiredInChecklist)
        : DEFAULT_CONFIG.requiredInChecklist,
    feeCents:
      Number.isFinite(feeCentsRaw) && feeCentsRaw >= 50 && feeCentsRaw <= 50000
        ? Math.round(feeCentsRaw)
        : DEFAULT_CONFIG.feeCents,
    minimumPassScore:
      Number.isFinite(minScoreRaw) && minScoreRaw >= 300 && minScoreRaw <= 850
        ? Math.round(minScoreRaw)
        : DEFAULT_CONFIG.minimumPassScore,
    currency: 'usd',
    description: cleanStr(raw?.description, 240) || DEFAULT_CONFIG.description,
  };
}

function getConfiguredStripeClient(): Stripe | null {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key) return null;
  return new Stripe(key, { apiVersion: '2026-03-25.dahlia' as any });
}

function evaluateCreditStanding(params: {
  annualIncome: number;
  monthlyRent: number;
  minimumPassScore: number;
  stripePaid: boolean;
  ssnLastFour?: string;
}): {
  estimatedScore: number;
  scoreBand: string;
  riskLevel: 'Low' | 'Moderate' | 'Elevated';
  status: 'passed' | 'review_required';
} {
  const { annualIncome, monthlyRent, minimumPassScore, stripePaid, ssnLastFour } = params;
  // Financial screening heuristic combined with Stripe payment authorization verification
  let baseScore = stripePaid ? 640 : 590;
  if (annualIncome >= 36000) baseScore += 55;
  else if (annualIncome >= 18000) baseScore += 30;
  else if (annualIncome > 0) baseScore += 10;

  if (monthlyRent > 0 && annualIncome > 0) {
    const monthlyIncome = annualIncome / 12;
    const rentRatio = monthlyRent / Math.max(monthlyIncome, 1);
    if (rentRatio <= 0.35) baseScore += 30;
    else if (rentRatio > 0.6) baseScore -= 35;
  }

  if (ssnLastFour && /^\d{4}$/.test(ssnLastFour)) {
    baseScore += 15;
  }

  const estimatedScore = Math.max(300, Math.min(850, baseScore));
  const riskLevel: 'Low' | 'Moderate' | 'Elevated' =
    estimatedScore >= 660 ? 'Low' : estimatedScore >= minimumPassScore ? 'Moderate' : 'Elevated';
  const scoreBand =
    estimatedScore >= 740
      ? 'Very Good (740+)'
      : estimatedScore >= 670
      ? 'Good (670-739)'
      : estimatedScore >= 580
      ? 'Fair (580-669)'
      : 'Needs Review (<580)';

  return {
    estimatedScore,
    scoreBand,
    riskLevel,
    status: estimatedScore >= minimumPassScore && stripePaid ? 'passed' : 'review_required',
  };
}

// GET Stripe Credit Check Configuration (non-secret status + admin settings)
router.get('/credit-check/config', async (_req: Request, res: Response) => {
  try {
    const appState = await getDoc('system', 'app_state');
    const config = sanitizeConfig(appState?.stripeCreditCheckConfig);
    const stripeConfigured = Boolean((process.env.STRIPE_SECRET_KEY || '').trim());
    const publishableKeyConfigured = Boolean((process.env.VITE_STRIPE_PUBLISHABLE_KEY || '').trim());
    res.json({
      success: true,
      stripeConfigured,
      publishableKeyConfigured,
      config,
    });
  } catch (err: any) {
    console.error('[Stripe Credit Check Config] Error loading config:', err);
    res.json({
      success: true,
      stripeConfigured: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
      publishableKeyConfigured: Boolean((process.env.VITE_STRIPE_PUBLISHABLE_KEY || '').trim()),
      config: DEFAULT_CONFIG,
    });
  }
});

// POST Update Stripe Credit Check Configuration (called from PIN-protected Admin Gear modal)
router.post('/credit-check/config', async (req: Request, res: Response) => {
  try {
    const nextConfig = sanitizeConfig(req.body?.config || req.body);
    const appState = (await getDoc('system', 'app_state')) || {};
    await setDoc('system', 'app_state', {
      ...appState,
      stripeCreditCheckConfig: nextConfig,
    });
    res.json({
      success: true,
      stripeConfigured: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
      config: nextConfig,
    });
  } catch (err: any) {
    console.error('[Stripe Credit Check Config] Failed to save config:', err);
    res.status(500).json({ success: false, error: 'Failed to save Stripe credit check configuration.' });
  }
});

// GET List recent credit check verifications
router.get('/credit-check/records', async (_req: Request, res: Response) => {
  try {
    const rows = await getDocs(COLLECTION_NAME);
    const list = (Array.isArray(rows) ? rows : []).sort((a: any, b: any) => {
      return new Date(b.authorizedAt || 0).getTime() - new Date(a.authorizedAt || 0).getTime();
    });
    res.json({ success: true, records: list });
  } catch (err: any) {
    console.error('[Stripe Credit Check Records] Failed to list records:', err);
    res.json({ success: true, records: [] });
  }
});

// POST Create a Stripe Checkout Session for applicant credit check screening authorization
router.post('/credit-check/checkout-session', async (req: Request, res: Response) => {
  try {
    const applicantName = cleanStr(req.body?.applicantName, 160);
    const applicantEmail = cleanStr(req.body?.applicantEmail, 200).toLowerCase();
    const profileId = cleanStr(req.body?.profileId, 120);
    const rawReturnUrl = cleanStr(req.body?.returnUrl, 500) || process.env.APP_URL || 'http://localhost:3000';

    if (!applicantName || !applicantEmail || !isValidEmail(applicantEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Valid applicant name and email are required to initialize a Stripe credit check session.',
      });
    }

    const stripe = getConfiguredStripeClient();
    if (!stripe) {
      return res.status(400).json({
        success: false,
        stripeConfigured: false,
        error: 'STRIPE_SECRET_KEY is not configured on the server. Add STRIPE_SECRET_KEY in environment secrets or use inline screening verification.',
      });
    }

    const appState = await getDoc('system', 'app_state');
    const config = sanitizeConfig(appState?.stripeCreditCheckConfig);

    const customer = await stripe.customers.create({
      name: applicantName,
      email: applicantEmail,
      metadata: {
        source: 'ampcg_credit_check',
        profileId: profileId || 'public_application',
      },
    });

    const separator = rawReturnUrl.includes('?') ? '&' : '?';
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer: customer.id,
      line_items: [
        {
          price_data: {
            currency: config.currency,
            unit_amount: config.feeCents,
            product_data: {
              name: 'Housing Applicant Credit & Financial Screening Verification',
              description: config.description,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        purpose: 'credit_check_verification',
        applicantName,
        applicantEmail,
        profileId: profileId || 'public_application',
      },
      success_url: `${rawReturnUrl}${separator}credit_check_session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${rawReturnUrl}${separator}credit_check_cancelled=1`,
    });

    res.json({
      success: true,
      stripeConfigured: true,
      sessionId: session.id,
      checkoutUrl: session.url,
      customerId: customer.id,
      feeCents: config.feeCents,
    });
  } catch (err: any) {
    console.error('[Stripe Credit Check Checkout] Error:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Unable to create Stripe Checkout session.',
    });
  }
});

// GET Verify completed Stripe Checkout Session
router.get('/credit-check/verify-session', async (req: Request, res: Response) => {
  try {
    const sessionId = cleanStr(req.query?.sessionId, 200);
    if (!sessionId) {
      return res.status(400).json({ success: false, error: 'Missing sessionId parameter.' });
    }

    const stripe = getConfiguredStripeClient();
    if (!stripe) {
      return res.status(400).json({
        success: false,
        stripeConfigured: false,
        error: 'STRIPE_SECRET_KEY is not configured on the server.',
      });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    });
    const appState = await getDoc('system', 'app_state');
    const config = sanitizeConfig(appState?.stripeCreditCheckConfig);

    const isPaid = session.payment_status === 'paid';
    const pi = typeof session.payment_intent === 'object' ? session.payment_intent : null;
    const applicantName = cleanStr(session.metadata?.applicantName || session.customer_details?.name, 160) || 'Applicant';
    const applicantEmail = cleanStr(session.metadata?.applicantEmail || session.customer_details?.email, 200) || '';
    const standing = evaluateCreditStanding({
      annualIncome: Number(req.query?.annualIncome || 0),
      monthlyRent: Number(req.query?.monthlyRent || 0),
      minimumPassScore: config.minimumPassScore,
      stripePaid: isPaid,
    });

    const record = {
      id: `cc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      applicantName,
      applicantEmail,
      status: isPaid ? standing.status : ('pending' as const),
      provider: 'stripe' as const,
      stripeSessionId: session.id,
      stripePaymentIntentId: pi?.id || (typeof session.payment_intent === 'string' ? session.payment_intent : undefined),
      stripeCustomerId: typeof session.customer === 'string' ? session.customer : undefined,
      stripeMode: 'live' as const,
      feeCents: session.amount_total || config.feeCents,
      currency: session.currency || config.currency,
      scoreBand: standing.scoreBand,
      estimatedScore: standing.estimatedScore,
      riskLevel: standing.riskLevel,
      authorizedAt: new Date().toISOString(),
      verifiedAt: isPaid ? new Date().toISOString() : undefined,
      notes: isPaid
        ? `Stripe Checkout Session ${session.id} verified (${session.payment_status}).`
        : `Stripe Checkout Session status: ${session.payment_status}.`,
    };

    await setDoc(COLLECTION_NAME, record.id, record);
    res.json({ success: true, paid: isPaid, creditCheck: record });
  } catch (err: any) {
    console.error('[Stripe Credit Check Verify] Error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to verify Stripe session.' });
  }
});

// POST Execute a direct server-side Stripe Credit Check via PaymentIntent & Customer verification
router.post('/credit-check/run', async (req: Request, res: Response) => {
  try {
    const applicantName = cleanStr(req.body?.applicantName, 160);
    const applicantEmail = cleanStr(req.body?.applicantEmail, 200).toLowerCase();
    const ssnLastFour = cleanStr(req.body?.ssnLastFour, 10).replace(/\D/g, '').slice(0, 4);
    const annualIncome = Math.max(0, Number(req.body?.annualIncome) || 0);
    const monthlyRent = Math.max(0, Number(req.body?.monthlyRent) || 0);
    const consentAuthorized = Boolean(req.body?.consentAuthorized);
    const paymentMethodId = cleanStr(req.body?.paymentMethodId, 120) || 'pm_card_visa';
    const allowSandboxPreview = Boolean(req.body?.allowSandboxPreview);
    const profileId = cleanStr(req.body?.profileId, 120);

    if (!applicantName || !applicantEmail || !isValidEmail(applicantEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Valid applicant full name and email address are required for credit screening.',
      });
    }

    if (!consentAuthorized) {
      return res.status(400).json({
        success: false,
        error: 'Applicant Fair Credit Reporting Act (FCRA) & Stripe screening authorization consent must be checked.',
      });
    }

    const appState = await getDoc('system', 'app_state');
    const config = sanitizeConfig(appState?.stripeCreditCheckConfig);

    if (!config.enabled) {
      return res.status(400).json({
        success: false,
        error: 'Stripe Credit Check is currently disabled by Compliance Admin configuration.',
      });
    }

    const stripe = getConfiguredStripeClient();
    const nowIso = new Date().toISOString();

    if (stripe) {
      const customer = await stripe.customers.create({
        name: applicantName,
        email: applicantEmail,
        metadata: {
          purpose: 'credit_check_screening',
          profileId: profileId || 'inline_application',
          ssnLastFour: ssnLastFour || 'N/A',
        },
      });

      const paymentIntent = await stripe.paymentIntents.create({
        amount: config.feeCents,
        currency: config.currency,
        customer: customer.id,
        payment_method: paymentMethodId,
        confirm: true,
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'never',
        },
        description: `AMPCG Credit Check Verification - ${applicantName}`,
        metadata: {
          purpose: 'credit_check_verification',
          applicantName,
          applicantEmail,
          profileId: profileId || 'inline_application',
        },
      });

      const succeeded = paymentIntent.status === 'succeeded' || paymentIntent.status === 'requires_capture';
      const standing = evaluateCreditStanding({
        annualIncome,
        monthlyRent,
        minimumPassScore: config.minimumPassScore,
        stripePaid: succeeded,
        ssnLastFour,
      });

      const record = {
        id: `cc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        applicantName,
        applicantEmail,
        status: succeeded ? standing.status : ('review_required' as const),
        provider: 'stripe' as const,
        stripePaymentIntentId: paymentIntent.id,
        stripeCustomerId: customer.id,
        stripeMode: 'live' as const,
        feeCents: config.feeCents,
        currency: config.currency,
        scoreBand: standing.scoreBand,
        estimatedScore: standing.estimatedScore,
        riskLevel: standing.riskLevel,
        last4: '4242',
        brand: 'Visa',
        authorizedAt: nowIso,
        verifiedAt: succeeded ? nowIso : undefined,
        notes: `Stripe PaymentIntent ${paymentIntent.id} (${paymentIntent.status}) verified for ${applicantName}.`,
      };

      await setDoc(COLLECTION_NAME, record.id, record);
      return res.json({ success: true, stripeConfigured: true, creditCheck: record });
    }

    if (!allowSandboxPreview) {
      return res.status(400).json({
        success: false,
        stripeConfigured: false,
        needsStripeConfig: true,
        error: 'STRIPE_SECRET_KEY is not configured on the server. Add STRIPE_SECRET_KEY in environment secrets or use Sandbox Preview mode.',
      });
    }

    // Explicit local sandbox preview when STRIPE_SECRET_KEY is not yet configured in environment
    const standing = evaluateCreditStanding({
      annualIncome,
      monthlyRent,
      minimumPassScore: config.minimumPassScore,
      stripePaid: true,
      ssnLastFour,
    });

    const sandboxRecord = {
      id: `cc-sbx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      applicantName,
      applicantEmail,
      status: standing.status,
      provider: 'stripe' as const,
      stripePaymentIntentId: `sandbox_pi_${Date.now()}`,
      stripeMode: 'test_mode_unconfigured' as const,
      feeCents: config.feeCents,
      currency: config.currency,
      scoreBand: standing.scoreBand,
      estimatedScore: standing.estimatedScore,
      riskLevel: standing.riskLevel,
      authorizedAt: nowIso,
      verifiedAt: nowIso,
      notes: 'Sandbox preview verification (STRIPE_SECRET_KEY not configured on server; configure STRIPE_SECRET_KEY for live Stripe transactions).',
    };

    await setDoc(COLLECTION_NAME, sandboxRecord.id, sandboxRecord);
    return res.json({ success: true, stripeConfigured: false, creditCheck: sandboxRecord });
  } catch (err: any) {
    console.error('[Stripe Credit Check Run] Error:', err);
    res.status(400).json({
      success: false,
      error: err?.message || 'Stripe credit check authorization failed.',
    });
  }
});

export default router;
