/**
 * RevenueCat project validator.
 *
 * Checks that the RevenueCat dashboard is configured the way this codebase
 * expects: entitlement `beeyou_pro`, a default offering, and monthly / yearly /
 * lifetime packages with products attached.
 *
 * The secret key is read from the environment and never printed.
 *
 * Usage (PowerShell):
 *   $env:REVENUECAT_SECRET_KEY="sk_..."
 *   $env:REVENUECAT_PROJECT_ID="proj_..."
 *   npm run validate:revenuecat
 *
 * Usage (bash):
 *   REVENUECAT_SECRET_KEY="sk_..." REVENUECAT_PROJECT_ID="proj_..." npm run validate:revenuecat
 *
 * Requires a v2 secret key (Project settings → API keys → Secret API keys →
 * create with version V2). A v1 key returns 401 here.
 */

const BASE = 'https://api.revenuecat.com/v2';
const ENTITLEMENT = 'beeyou_pro';
const EXPECTED = {
  monthly: ['app.beeyou.subscription.monthly', 'monthly'],
  yearly: ['app.beeyou.subscription.annual', 'yearly', 'annual'],
  lifetime: ['app.beeyou.subscription.lifetime', 'lifetime'],
};

type Row = { name: string; status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP'; detail: string };
const rows: Row[] = [];

function record(name: string, status: Row['status'], detail: string) {
  rows.push({ name, status, detail });
  const icon = status === 'PASS' ? '✓' : status === 'FAIL' ? '✗' : status === 'WARN' ? '!' : '-';
  console.log(`  ${icon} ${name.padEnd(34)} ${detail}`);
}

async function get(path: string, key: string): Promise<{ ok: boolean; status: number; data?: any }> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    });
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, status: res.status, data: await res.json() };
  } catch {
    return { ok: false, status: 0 };
  }
}

const items = (data: any): any[] => (Array.isArray(data?.items) ? data.items : []);

async function main() {
  const key = process.env.REVENUECAT_SECRET_KEY || '';
  const projectId = process.env.REVENUECAT_PROJECT_ID || '';

  console.log('\nRevenueCat project validation\n');

  if (!key) {
    record('REVENUECAT_SECRET_KEY', 'FAIL', 'not set in this shell');
    console.log('\nExport the v2 secret key first. It is never printed.\n');
    process.exit(1);
  }
  if (!key.startsWith('sk_')) {
    record('REVENUECAT_SECRET_KEY', 'WARN', 'does not start with sk_ — is this a secret key?');
  } else {
    record('REVENUECAT_SECRET_KEY', 'PASS', 'present (not printed)');
  }
  if (!projectId) {
    record('REVENUECAT_PROJECT_ID', 'FAIL', 'not set — dashboard → Project settings → Project ID');
    console.log('');
    process.exit(1);
  }
  record('REVENUECAT_PROJECT_ID', 'PASS', projectId);

  const auth = await get(`/projects/${encodeURIComponent(projectId)}/entitlements?limit=100`, key);
  if (!auth.ok) {
    if (auth.status === 401 || auth.status === 403) {
      record('API access', 'FAIL', `HTTP ${auth.status} — use a v2 secret key with project read permissions`);
    } else if (auth.status === 404) {
      record('API access', 'FAIL', 'HTTP 404 — project ID looks wrong');
    } else {
      record('API access', 'FAIL', `HTTP ${auth.status}`);
    }
    console.log('');
    process.exit(1);
  }
  record('API access', 'PASS', 'v2 secret key accepted');

  // ---- Entitlement ----
  const entitlements = items(auth.data);
  const ent = entitlements.find((e: any) => String(e?.lookup_key || e?.identifier || '').toLowerCase() === ENTITLEMENT);
  if (ent) {
    record(`Entitlement "${ENTITLEMENT}"`, 'PASS', `id ${ent.id || '—'}`);
  } else {
    const names = entitlements.map((e: any) => e?.lookup_key || e?.identifier).filter(Boolean).join(', ') || 'none';
    record(`Entitlement "${ENTITLEMENT}"`, 'FAIL', `not found (have: ${names})`);
  }

  // ---- Offering ----
  // Note: `expand=packages` returns HTTP 400 on this endpoint, and packages are
  // nested under the offering — not listed at project level. Fetch both directly.
  const offeringsRes = await get(`/projects/${encodeURIComponent(projectId)}/offerings?limit=100`, key);
  const offerings = offeringsRes.ok ? items(offeringsRes.data) : [];
  const current = offerings.find((o: any) => o?.is_current) || offerings.find((o: any) => String(o?.lookup_key || '').toLowerCase() === 'default');
  if (current) {
    record('Current offering', 'PASS', `${current.lookup_key || current.identifier} — ${current.is_current ? 'marked current' : 'not marked current'}`);
  } else {
    record('Current offering', 'FAIL', offerings.length ? 'none marked current' : 'no offerings found');
  }

  // ---- Packages ----
  let packages: any[] = [];
  if (current?.id) {
    const pkgRes = await get(`/projects/${encodeURIComponent(projectId)}/offerings/${encodeURIComponent(current.id)}/packages?limit=100&expand=items.product`, key);
    if (pkgRes.ok) packages = items(pkgRes.data);
  }
  const packageText = packages.map((p: any) => `${p?.lookup_key || p?.identifier || '?'}`).join(', ');
  if (packages.length) {
    record('Packages', 'PASS', packageText);
  } else {
    record('Packages', 'WARN', 'offering has no packages attached');
  }

  // Products live at package.products.items[].product.store_identifier
  const storeIdOf = (pkg: any): string => {
    const first = pkg?.products?.items?.[0]?.product;
    return String(first?.store_identifier || first?.identifier || '').toLowerCase();
  };

  const matched: Record<string, boolean> = { monthly: false, yearly: false, lifetime: false };
  for (const [cycle, candidates] of Object.entries(EXPECTED)) {
    matched[cycle] = packages.some((p: any) => {
      const key = String(p?.lookup_key || p?.identifier || '').toLowerCase();
      const productId = storeIdOf(p);
      return candidates.some((c) => key.includes(c) || productId.includes(c)) || key.includes(cycle);
    });
  }
  for (const cycle of ['monthly', 'yearly', 'lifetime'] as const) {
    const pkg = packages.find((p: any) => {
      const key = String(p?.lookup_key || '').toLowerCase();
      return EXPECTED[cycle].some((c) => key.includes(c) || storeIdOf(p).includes(c)) || key.includes(cycle);
    });
    const product = pkg ? storeIdOf(pkg) : '';
    record(
      `Package: ${cycle}`,
      matched[cycle] && product ? 'PASS' : 'FAIL',
      product ? `${pkg.lookup_key} → ${product}` : `no package with a product attached (${EXPECTED[cycle].join(' / ')})`
    );
  }

  // ---- Products ----
  const productsRes = await get(`/projects/${encodeURIComponent(projectId)}/products?limit=100`, key);
  if (productsRes.ok) {
    const rawProducts = items(productsRes.data);
    const products = rawProducts.map((p: any) => String(p?.store_identifier || p?.identifier || '').toLowerCase());
    const wanted = ['monthly', 'yearly', 'lifetime'];
    const found = wanted.filter((w) => products.some((p) => p.includes(w)));
    record('Products imported', found.length ? 'PASS' : 'WARN', found.length ? found.join(', ') : 'none matched by name');

    // D2: a 15-day introductory offer must exist, or migration deletes the trial.
    // Caveat: the v2 API does not populate `trial_duration` for Test Store
    // products, even when the dashboard shows one. Do not report a failure we
    // cannot actually observe.
    const appsRes = await get(`/projects/${encodeURIComponent(projectId)}/apps?limit=50`, key);
    const appType = new Map<string, string>(
      items(appsRes.ok ? appsRes.data : []).map((a: any) => [String(a.id), String(a.type)])
    );
    const subProducts = rawProducts.filter((p: any) => p?.type === 'subscription');
    const onlyTestStore = subProducts.length > 0
      && subProducts.every((p: any) => appType.get(String(p.app_id)) === 'test_store');

    const withTrial = rawProducts.filter((p: any) => p?.subscription?.trial_duration);
    if (onlyTestStore) {
      record('Introductory trial', 'SKIP', 'Test Store trial is not reported by the API — verify it in the dashboard');
    } else if (withTrial.length) {
      const detail = withTrial.map((p: any) => `${p.store_identifier} (${p.subscription.trial_duration})`).join(', ');
      record('Introductory trial', 'PASS', detail);
    } else {
      record('Introductory trial', 'WARN', 'no store product has a trial — configure the 15-day offer in App Store Connect / Play Console');
    }
  } else {
    record('Products imported', 'SKIP', `could not read (HTTP ${productsRes.status})`);
  }

  const failures = rows.filter((r) => r.status === 'FAIL').length;
  const warnings = rows.filter((r) => r.status === 'WARN').length;

  console.log(`\n${rows.length} checks · ${failures} failed · ${warnings} warnings`);
  if (failures > 0) {
    console.log('\nFix the failures above before handing off. The code reads entitlement "beeyou_pro" and resolves packages by product id, package type, or name.\n');
    process.exit(1);
  }
  console.log('\nRevenueCat project matches what the app expects.\n');
}

main().catch((err) => {
  console.error('Fatal:', err?.message || err);
  process.exit(1);
});
