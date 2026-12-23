export function formatDateID(dateStr, locale = 'id') {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;

  const intlLocale = locale === 'en' ? 'en-US' : 'id-ID';
  return new Intl.DateTimeFormat(intlLocale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getVesselStatusMeta(status, locale = 'id') {
  const isEn = locale === 'en';
  switch (status) {
    case 'in_development':
      return {
        label: 'In Development',
        badgeClass:
          'border-artha-warning/40 bg-artha-warning/10 text-artha-warning',
      };
    case 'testing':
      return {
        label: isEn ? 'Testing' : 'Uji Coba',
        badgeClass:
          'border-artha-info/40 bg-artha-info/10 text-artha-info',
      };
    case 'active':
      return {
        label: isEn ? 'Active / Competition Ready' : 'Aktif / Siap Lomba',
        badgeClass:
          'border-artha-success/40 bg-artha-success/10 text-artha-success',
      };
    case 'retired':
      return {
        label: isEn ? 'Archived' : 'Arsip',
        badgeClass:
          'border-artha-secondary/30 bg-artha-secondary/10 text-artha-secondary',
      };
    default:
      return {
        label: status || 'Draft',
        badgeClass:
          'border-artha-secondary/30 bg-artha-secondary/10 text-artha-secondary',
      };
  }
}

export function getMilestoneStatusMeta(phase, locale = 'id') {
  const isEn = locale === 'en';
  switch (phase) {
    case 'done':
      return {
        label: isEn ? 'Completed' : 'Selesai',
        dotClass: 'bg-artha-success',
      };
    case 'in_progress':
      return {
        label: isEn ? 'In Progress' : 'Berjalan',
        dotClass: 'bg-artha-warning',
      };
    default:
      return {
        label: isEn ? 'Planned' : 'Rencana',
        dotClass: 'bg-artha-secondary',
      };
  }
}

export function calcOverallProgress(milestones) {
  if (!Array.isArray(milestones) || milestones.length === 0) return 0;
  const total = milestones.reduce(
    (sum, item) => sum + Math.min(100, Math.max(0, item?.progress_percent || 0)),
    0
  );
  return Math.round(total / milestones.length);
}

export function getPartnerTierLabel(tier, locale = 'id') {
  const mapId = {
    utama: 'Sponsor Utama',
    pendukung: 'Sponsor Pendukung',
    kampus: 'Dukungan Institusi',
    media_partner: 'Media Partner',
  };
  const mapEn = {
    utama: 'Main Sponsor',
    pendukung: 'Supporting Sponsor',
    kampus: 'Institutional Support',
    media_partner: 'Media Partner',
  };
  const map = locale === 'en' ? mapEn : mapId;
  return map[tier] ?? tier;
}

export function buildWhatsAppUrl(number, message) {
  if (!number) return '#';
  const cleaned = String(number).replace(/\D/g, '');
  const base = `https://wa.me/${cleaned}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function getStatusBadgeMeta(status, locale = 'id') {
  return getVesselStatusMeta(status, locale);
}

export function getYouTubeEmbedUrl(rawUrl) {
  if (!rawUrl) return null;
  const match = rawUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}
