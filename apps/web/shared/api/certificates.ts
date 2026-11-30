import {
  buildQueryString,
  fetchAPI,
  getStrapiMediaUrl,
  type StrapiResponse,
} from '../lib/strapi';
import type { StrapiCertificate, StrapiMedia } from './types/strapi';
import certificatePreviewFiles from './certificate-previews.json';

const bundledCertificatePreviews = new Set(certificatePreviewFiles);

export interface CertificateData {
  id: string;
  title: string;
  company: string;
  year: string | null;
  fileType: string;
  fileMime: string;
  fileUrl: string;
  previewImageUrl: string | null;
  order: number;
}

function resolvePreviewImageUrl(file: StrapiMedia, fileUrl: string): string | null {
  const previewUrl = getStrapiMediaUrl(file.previewUrl);
  if (previewUrl) {
    return previewUrl;
  }

  if (file.mime === 'application/pdf') {
    // Match the original upload filename, including its Strapi hash.
    const [urlWithoutQuery] = fileUrl.split(/[?#]/, 1);
    const stem = urlWithoutQuery.split('/').at(-1)?.replace(/\.pdf$/i, '');
    return stem && bundledCertificatePreviews.has(stem)
      ? `/certificate-previews/${stem}.webp`
      : null;
  }

  if (!file.mime.startsWith('image/')) return null;

  const candidates = [
    file.formats?.medium?.url,
    file.formats?.small?.url,
    file.formats?.thumbnail?.url,
    file.url,
  ];

  for (const candidate of candidates) {
    const resolved = getStrapiMediaUrl(candidate);
    if (resolved) {
      return resolved;
    }
  }

  return null;
}

function normalizeFileType(fileType: string | null | undefined, file: StrapiMedia): string {
  const fromField = fileType?.trim();
  if (fromField) {
    return fromField.toUpperCase();
  }

  const fromExt = file.ext?.replace(/^\./, '').trim();
  if (fromExt) {
    return fromExt.toUpperCase();
  }

  if (file.mime === 'application/pdf') {
    return 'PDF';
  }

  if (file.mime.startsWith('image/')) {
    return file.mime.replace('image/', '').toUpperCase();
  }

  return 'FILE';
}

export async function getCertificates(limit?: number): Promise<StrapiCertificate[]> {
  const certificates: StrapiCertificate[] = [];
  let pageCount = 1;

  for (let page = 1; page <= pageCount; page += 1) {
    const query = buildQueryString({
      fields: ['title', 'slug', 'company', 'year', 'fileType', 'order', 'sourceFileId'],
      populate: ['file'],
      sort: ['order:asc', 'id:asc'],
      pagination: { page, pageSize: 100 },
    });
    const response = await fetchAPI<StrapiResponse<StrapiCertificate[]>>(`/certificates${query}`);
    certificates.push(...response.data);
    pageCount = response.meta.pagination?.pageCount ?? page;
  }

  // Keep the editorial order within each year and place undated documents last.
  certificates.sort((a, b) => (b.year ?? Number.MIN_SAFE_INTEGER) - (a.year ?? Number.MIN_SAFE_INTEGER));
  return limit === undefined || limit < 0 ? certificates : certificates.slice(0, limit);
}

export function transformToCertificateData(certificate: StrapiCertificate): CertificateData {
  if (!certificate.file) {
    throw new Error(`Certificate "${certificate.slug}" is missing file relation.`);
  }

  const file = certificate.file;
  const fileUrl = getStrapiMediaUrl(file.url);

  if (!fileUrl) {
    throw new Error(`Certificate "${certificate.slug}" is missing file.url.`);
  }

  const previewImageUrl = resolvePreviewImageUrl(file, fileUrl);

  return {
    id: certificate.documentId,
    title: certificate.title,
    company: certificate.company,
    year: certificate.year ? String(certificate.year) : null,
    fileType: normalizeFileType(certificate.fileType, file),
    fileMime: file.mime,
    fileUrl,
    previewImageUrl,
    order: certificate.order,
  };
}
