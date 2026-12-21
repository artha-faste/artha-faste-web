import { getMockData, MOCK_DATA_NOTICE } from './mockData.js';

const DIRECTUS_URL = (import.meta.env.DIRECTUS_URL || '').replace(/\/$/, '');
const USE_MOCK_DATA = import.meta.env.USE_MOCK_DATA === 'true';
const MOCK_MODE = USE_MOCK_DATA || !DIRECTUS_URL;

export async function directusFetch(path, params = {}) {
  if (MOCK_MODE) {
    console.info(`[mockData] ${MOCK_DATA_NOTICE}`);
    return getMockData(path, params);
  }

  if (!DIRECTUS_URL) {
    throw new Error('DIRECTUS_URL belum dikonfigurasi di file .env.');
  }

  const url = new URL(`${DIRECTUS_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(
      `Directus API error ${response.status} pada ${path}: ${await response.text()}`
    );
  }

  const json = await response.json();
  return json.data;
}

export function getAssetUrl(fileId, options = {}) {
  if (!fileId) return '';
  const baseUrl = (
    import.meta.env.PUBLIC_DIRECTUS_URL || DIRECTUS_URL
  ).replace(/\/$/, '');

  if (!baseUrl) return MOCK_MODE ? '/favicon.svg' : '';

  const url = new URL(`${baseUrl}/assets/${fileId}`);

  if (options.width) url.searchParams.set('width', String(options.width));
  if (options.height) url.searchParams.set('height', String(options.height));
  if (options.quality) url.searchParams.set('quality', String(options.quality));
  if (options.format) url.searchParams.set('format', options.format);
  if (options.fit) url.searchParams.set('fit', options.fit);

  return url.toString();
}

// --- Fungsi Query Koleksi MVP ---

export const getSiteSettings = () => directusFetch('/items/site_settings');

export const getLogoMeanings = () =>
  directusFetch('/items/logo_meanings', { sort: 'sort' });

export const getDepartments = () =>
  directusFetch('/items/departments', { sort: 'sort' });

export const getPeriods = () =>
  directusFetch('/items/periods', { sort: '-start_year,sort' });

export const getMembers = (onlyCurrent = false) =>
  directusFetch('/items/members', {
    'filter[status][_eq]': 'published',
    ...(onlyCurrent ? { 'filter[period][is_current][_eq]': 'true' } : {}),
    fields:
      '*,department.id,department.name,department.slug,period.id,period.label,period.is_current',
    sort: '-is_head,sort',
    limit: -1,
  });

export const getAdvisors = () =>
  directusFetch('/items/advisors', {
    'filter[status][_eq]': 'published',
    sort: 'sort',
  });

export const getVesselMilestones = () =>
  directusFetch('/items/vessel_milestones', {
    sort: 'sort',
  });

export const getVessels = () =>
  directusFetch('/items/vessels', {
    'filter[status][_eq]': 'published',
    fields: '*,milestones.*,gallery.directus_files_id',
    'deep[milestones][_sort]': 'sort',
    sort: 'sort',
  });

export const getFeaturedVessel = async () => {
  const rows = await directusFetch('/items/vessels', {
    'filter[status][_eq]': 'published',
    'filter[is_featured][_eq]': 'true',
    fields: '*,milestones.*,gallery.directus_files_id',
    'deep[milestones][_sort]': 'sort',
    sort: 'sort',
    limit: 1,
  });
  return rows[0] ?? null;
};

export const getPosts = (limit = -1) =>
  directusFetch('/items/posts', {
    'filter[status][_eq]': 'published',
    sort: '-published_at',
    limit,
  });

export const getAchievements = (limit = -1) =>
  directusFetch('/items/achievements', {
    'filter[status][_eq]': 'published',
    fields: '*,vessel.id,vessel.name,vessel.slug,period.id,period.label',
    sort: '-year,-event_date',
    limit,
  });

export const getPartners = () =>
  directusFetch('/items/partners', {
    'filter[status][_eq]': 'published',
    sort: 'tier,sort',
  });

export const getFaqs = async () => {
  try {
    const rows = await directusFetch('/items/faqs', {
      'filter[status][_eq]': 'published',
      sort: 'sort',
    });
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    console.warn('[getFaqs] Koleksi faqs belum tersedia:', error?.message);
    return [];
  }
};
