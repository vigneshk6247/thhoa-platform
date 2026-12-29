import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/shared/Container";
import { GalleryBrowser } from "@/components/shared/GalleryBrowser";
import { PageHero } from "@/components/shared/PageHero";
import { tnhoaService } from "@/services/api";

export async function generateStaticParams() {
  const { photos } = await tnhoaService.getGallery();
  return photos.flatMap((photo) => photo.slug ? [{ slug: photo.slug }] : []);
}

async function getGalleryAlbum(slug: string) {
  const { photos } = await tnhoaService.getGallery();
  return photos.find((photo) => photo.slug === slug);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const album = await getGalleryAlbum(slug);
  if (!album) return { title: "Gallery Not Found" };

  return {
    title: album.title,
    description: album.caption || `Photos from ${album.title}.`,
    alternates: { canonical: `/gallery/${album.slug}` },
    openGraph: {
      title: album.title,
      description: album.caption || `Photos from ${album.title}.`,
      images: [{ url: album.image, alt: album.title }],
    },
  };
}

export default async function GalleryAlbumPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const album = await getGalleryAlbum(slug);

  if (!album) notFound();

  return (
    <>
      <PageHero
        eyebrow="Photo Gallery"
        title={album.title}
        description={album.caption || `Photographs from ${album.title}.`}
        breadcrumbs={[
          { label: "Gallery", href: "/gallery" },
          { label: album.title },
        ]}
      />
      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container>
          <GalleryBrowser key={album.slug} photos={[album]} albumDetail />
        </Container>
      </section>
    </>
  );
}
