import Image from "next/image";
import { PHOTOS } from "@/lib/photos";

// Fills whatever box it's in. `id` is a library photo, `src` an owner's own upload (those need the login cookie, so they skip the optimizer).
export default function Photo({ id, src, alt = "", sizes = "100vw", priority }) {
  const photo = PHOTOS[id];
  return <Image src={src || `/photos/${id}.jpg`} alt={alt} fill sizes={sizes} priority={priority} unoptimized={Boolean(src)} style={{ objectFit: "cover", objectPosition: src ? undefined : photo.at }} />;
}
export const Credit = ({ id }) => {
  const { place, by } = PHOTOS[id];
  return <p className="credit">{place}. Library photo by {by}.</p>;
};
