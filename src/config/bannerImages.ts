import type { ImageSourcePropType } from "react-native";

const bannerImageSources = {
  sddefault: require("../../assets/do-it/sddefault.jpg"),
  maxresdefault: require("../../assets/do-it/maxresdefault.jpg"),
  mqdefault: require("../../assets/do-it/mqdefault.jpg"),
  hqdefault: require("../../assets/do-it/hqdefault.jpg"),
  wallpaper2you_54615: require("../../assets/do-it/wallpaper2you_54615.png"),
  desktop_shia_thumbnail: require("../../assets/do-it/desktop-wallpaper-shia-labeouf-s-intense-motivational-speech-just-do-it-thumbnail.jpg"),
  shia_just_do_it: require("../../assets/do-it/19-196232_shia-labeouf-just-do-it.jpg"),
  images: require("../../assets/do-it/images.jpeg"),
  images_alt: require("../../assets/do-it/images (1).jpeg"),
  product_61ThvjyXp8L: require("../../assets/do-it/61ThvjyXp8L.png"),
  gif_motivation: require("../../assets/do-it/205030145a1abcaed4efe27133eb23c6.340x255x61.gif"),
} as const;

export type BannerImageId = keyof typeof bannerImageSources;

export const activeBannerImageIds: readonly BannerImageId[] = [
  "sddefault",
  "maxresdefault",
  "mqdefault",
  "hqdefault",
  "wallpaper2you_54615",
  "desktop_shia_thumbnail",
  "shia_just_do_it",
  "images",
  "product_61ThvjyXp8L",
  "gif_motivation",
];

export function getBannerImages(): ImageSourcePropType[] {
  const list = activeBannerImageIds.map((id) => bannerImageSources[id]);
  return list.length > 0 ? [...list] : [bannerImageSources.sddefault];
}
