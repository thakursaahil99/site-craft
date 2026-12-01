import type { ContentSection, SiteContent } from "./schema";

export type PlacedPhoto = { url: string; alt?: string };

/**
 * Puts the owner's photos into the generated content: the first photo becomes the
 * hero image, the second the about image, and every photo appears in the gallery.
 * The AI never invents image URLs, so this is the only way photos enter a site.
 */
export function placePhotos(content: SiteContent, photos: PlacedPhoto[]): SiteContent {
  if (!photos.length) return content;
  const name = content.business.name;
  const withAlt = photos.map((photo, index) => ({ url: photo.url, alt: photo.alt || `${name} photo ${index + 1}` }));
  let sections: ContentSection[] = content.sections.map((section) => {
    if (section.type === "hero" && !section.image) return { ...section, image: withAlt[0].url };
    if (section.type === "about" && !section.image && withAlt[1]) return { ...section, image: withAlt[1].url };
    return section;
  });

  const gallery = sections.find((section) => section.type === "gallery");
  if (gallery && gallery.type === "gallery") {
    sections = sections.map((section) =>
      section === gallery ? { ...gallery, images: [...(gallery.images ?? []), ...withAlt.map((p) => ({ url: p.url, alt: p.alt, caption: undefined }))] } : section,
    );
  } else if (withAlt.length >= 2) {
    const galleryIndex = sections.findIndex((section) => section.type === "contact");
    const newGallery: ContentSection = {
      id: "gallery",
      type: "gallery",
      heading: content.meta?.lang === "hi" ? "Ek jhalak" : "A closer look",
      body: undefined,
      images: withAlt.map((p) => ({ url: p.url, alt: p.alt, caption: undefined })),
    };
    sections.splice(galleryIndex === -1 ? sections.length : galleryIndex, 0, newGallery);
  }
  return { ...content, sections };
}

/** All image URLs used by a site, for thumbnails and cleanup. */
export function collectImages(content: SiteContent): string[] {
  const urls: string[] = [];
  for (const section of content.sections) {
    if ((section.type === "hero" || section.type === "about") && section.image) urls.push(section.image);
    if (section.type === "gallery") section.images?.forEach((image) => urls.push(image.url));
    if (section.type === "rooms") section.items?.forEach((item) => item.image && urls.push(item.image));
  }
  return urls;
}
