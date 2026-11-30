import assert from "node:assert/strict";
import test from "node:test";
import {
  getCertificates,
  transformToCertificateData,
  type CertificateData,
} from "../api/certificates";
import type { StrapiCertificate, StrapiMedia } from "../api/types/strapi";

function createMedia(overrides: Partial<StrapiMedia> = {}): StrapiMedia {
  return {
    id: 1,
    documentId: "media-document-id",
    name: "certificate.pdf",
    alternativeText: null,
    caption: null,
    width: null,
    height: null,
    formats: null,
    hash: "media-hash",
    ext: ".pdf",
    mime: "application/pdf",
    size: 613395,
    url: "https://storage.yandexcloud.net/ncfg-test/certificate.pdf",
    previewUrl: null,
    provider: "aws-s3",
    ...overrides,
  };
}

function createCertificate(file: StrapiMedia, overrides: Partial<StrapiCertificate> = {}): StrapiCertificate {
  return {
    id: 1,
    documentId: "certificate-document-id",
    title: "Благодарность за участие",
    slug: "blagodarnost-za-uchastie",
    company: "НЦФГ",
    year: 2024,
    fileType: "pdf",
    file,
    order: 0,
    sourceFileId: null,
    createdAt: "2026-04-14T00:00:00.000Z",
    updatedAt: "2026-04-14T00:00:00.000Z",
    publishedAt: "2026-04-14T00:00:00.000Z",
    ...overrides,
  };
}

function transform(file: StrapiMedia, overrides?: Partial<StrapiCertificate>): CertificateData {
  return transformToCertificateData(createCertificate(file, overrides));
}

test("getCertificates sorts all pages by newest issue year before applying a limit", async (t) => {
  const env = {
    STRAPI_SOURCE: "local",
    STRAPI_LOCAL_URL: "https://cms.example.test",
    STRAPI_LOCAL_API_TOKEN: "test-fixture-only",
  };
  const previous = Object.keys(env).map((key) => [key, process.env[key]] as const);
  Object.assign(process.env, env);
  t.after(() => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const file = createMedia();
  const firstPage = [
    createCertificate(file, { id: 1, year: null, order: 10 }),
    createCertificate(file, { id: 2, year: 2019, order: 20 }),
    createCertificate(file, { id: 3, year: 2022, order: 30 }),
  ];
  const secondPage = [
    createCertificate(file, { id: 4, year: 2023, order: 40 }),
    createCertificate(file, { id: 5, year: 2022, order: 50 }),
    createCertificate(file, { id: 6, year: null, order: 60 }),
  ];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const page = new URL(url).searchParams.get("pagination[page]");
    return Response.json({
      data: page === "2" ? secondPage : firstPage,
      meta: { pagination: { pageCount: 2 } },
    });
  });

  assert.deepEqual((await getCertificates()).map(({ id }) => id), [4, 3, 5, 2, 1, 6]);
  assert.deepEqual((await getCertificates(2)).map(({ id }) => id), [4, 3]);
});

test("transformToCertificateData falls back for PDFs without a thumbnail", () => {
  const certificate = transform(createMedia());

  assert.equal(certificate.fileMime, "application/pdf");
  assert.equal(certificate.previewImageUrl, null);
  assert.equal(certificate.fileType, "PDF");
});

test("transformToCertificateData uses a bundled thumbnail for a matching PDF", () => {
  const stem = "sber_marathon_financial_literacy_520cb3b9ef";
  const fileUrl = `https://storage.yandexcloud.net/ncfg-test/${stem}.pdf?version=1`;
  const certificate = transform(createMedia({ url: fileUrl }));

  assert.equal(certificate.fileUrl, fileUrl);
  assert.equal(certificate.previewImageUrl, `/certificate-previews/${stem}.webp`);
});

test("transformToCertificateData prefers previewUrl when Strapi provides one", () => {
  const certificate = transform(
    createMedia({
      previewUrl: "https://storage.yandexcloud.net/ncfg-test/certificate-preview.png",
    })
  );

  assert.equal(
    certificate.previewImageUrl,
    "https://storage.yandexcloud.net/ncfg-test/certificate-preview.png"
  );
});

test("transformToCertificateData falls back for unsupported file types", () => {
  const certificate = transform(
    createMedia({
      name: "certificate.docx",
      ext: ".docx",
      mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      url: "https://storage.yandexcloud.net/ncfg-test/certificate.docx",
    }),
    { fileType: "" }
  );

  assert.equal(certificate.fileType, "DOCX");
  assert.equal(certificate.previewImageUrl, null);
});
