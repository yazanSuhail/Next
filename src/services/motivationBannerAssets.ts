import {
  copyAsync,
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
} from "expo-file-system/legacy";
import { Platform } from "react-native";

const DIR_SEGMENT = "motivation-banner";

type PickedImageAsset = {
  uri: string;
  fileName?: string | null;
  mimeType?: string;
  type?: string | null;
};

export type PickMotivationImagesResult =
  | { ok: true; paths: string[] }
  | {
      ok: false;
      reason:
        | "native_unavailable"
        | "permission_denied"
        | "canceled_or_empty"
        | "import_failed";
    };

async function loadImagePicker(): Promise<
  typeof import("expo-image-picker") | null
> {
  try {
    return await import("expo-image-picker");
  } catch {
    return null;
  }
}

function mediaLibraryAllowed(
  perm: Awaited<
    ReturnType<
      typeof import("expo-image-picker").getMediaLibraryPermissionsAsync
    >
  >,
  PS: typeof import("expo-image-picker").PermissionStatus,
): boolean {
  if (perm.granted || perm.status === PS.GRANTED) return true;
  return "accessPrivileges" in perm && perm.accessPrivileges === "limited";
}

async function ensurePickerPermission(
  ImagePicker: typeof import("expo-image-picker"),
): Promise<boolean> {
  const PS = ImagePicker.PermissionStatus;
  const cur = await ImagePicker.getMediaLibraryPermissionsAsync();
  if (mediaLibraryAllowed(cur, PS)) return true;
  const req = await ImagePicker.requestMediaLibraryPermissionsAsync();
  return mediaLibraryAllowed(req, PS);
}

function motivationBannerDirUri(): string | null {
  const base = documentDirectory;
  if (!base) return null;
  return `${base}${DIR_SEGMENT}/`;
}

async function ensureMotivationBannerDir(): Promise<string | null> {
  try {
    const dir = motivationBannerDirUri();
    if (!dir) return null;
    const info = await getInfoAsync(dir);
    if (!info.exists) {
      await makeDirectoryAsync(dir, { intermediates: true });
    }
    return dir;
  } catch {
    return null;
  }
}

function extFromAsset(asset: PickedImageAsset): string {
  const name = asset.fileName ?? asset.uri;
  const match = /\.([a-zA-Z0-9]{1,8})(\?|#|$)/.exec(name);
  if (match) return "." + match[1].toLowerCase();
  const mt = asset.mimeType;
  if (mt === "image/png") return ".png";
  if (mt === "image/webp") return ".webp";
  if (mt === "image/gif") return ".gif";
  return ".jpg";
}

async function copyAssetToMotivationDir(
  asset: PickedImageAsset,
): Promise<string | null> {
  try {
    const dir = await ensureMotivationBannerDir();
    if (!dir) return null;
    const ext = extFromAsset(asset);
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
    const dest = `${dir}${name}`;
    await copyAsync({ from: asset.uri, to: dest });
    return dest;
  } catch {
    return null;
  }
}

export async function pickAndImportMotivationImages(): Promise<PickMotivationImagesResult> {
  if (Platform.OS === "web") {
    return { ok: false, reason: "canceled_or_empty" };
  }

  const ImagePicker = await loadImagePicker();
  if (!ImagePicker?.launchImageLibraryAsync) {
    return { ok: false, reason: "native_unavailable" };
  }

  try {
    const allowed = await ensurePickerPermission(ImagePicker);
    if (!allowed) {
      return { ok: false, reason: "permission_denied" };
    }
  } catch {
    return { ok: false, reason: "permission_denied" };
  }

  try {
    const launchOpts: import("expo-image-picker").ImagePickerOptions = {
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 1,
    };
    if (Platform.OS === "ios") {
      launchOpts.shouldDownloadFromNetwork = true;
      launchOpts.preferredAssetRepresentationMode =
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible;
    }
    const result = await ImagePicker.launchImageLibraryAsync(launchOpts);
    if (result.canceled || !result.assets?.length) {
      return { ok: false, reason: "canceled_or_empty" };
    }
    const images = result.assets.filter((a) => a.type !== "video");
    if (images.length === 0) {
      return { ok: false, reason: "canceled_or_empty" };
    }
    const paths: string[] = [];
    for (const asset of images) {
      const path = await copyAssetToMotivationDir(asset);
      if (path) paths.push(path);
    }
    if (paths.length === 0) {
      return { ok: false, reason: "import_failed" };
    }
    return { ok: true, paths };
  } catch {
    return { ok: false, reason: "canceled_or_empty" };
  }
}

export async function deleteMotivationBannerFile(uri: string): Promise<void> {
  try {
    const info = await getInfoAsync(uri);
    if (info.exists) await deleteAsync(uri, { idempotent: true });
  } catch {
    return;
  }
}

export async function pruneStoredBannerPaths(
  paths: string[],
): Promise<string[]> {
  const next: string[] = [];
  for (const p of paths) {
    try {
      const info = await getInfoAsync(p);
      if (info.exists) next.push(p);
    } catch {
      continue;
    }
  }
  return next;
}
