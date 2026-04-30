import {
  copyAsync,
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
} from "expo-file-system/legacy";
import { Platform } from "react-native";

async function loadExpoFile(): Promise<
  typeof import("expo-file-system").File | null
> {
  try {
    const mod = await import("expo-file-system");
    return mod.File ?? null;
  } catch {
    return null;
  }
}

async function loadDocumentPicker(): Promise<
  typeof import("expo-document-picker") | null
> {
  try {
    return await import("expo-document-picker");
  } catch {
    return null;
  }
}

const DIR_SEGMENT = "done-sound";

export type PickDoneSoundResult =
  | { ok: true; path: string }
  | {
      ok: false;
      reason: "native_unavailable" | "canceled_or_empty" | "import_failed";
      detail?: string;
    };

type NextToken = "next";

function doneSoundDirUri(): string | null {
  const base = documentDirectory;
  if (!base) return null;
  return `${base}${DIR_SEGMENT}/`;
}

async function ensureDoneSoundDir(): Promise<string | null> {
  try {
    const dir = doneSoundDirUri();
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

function extFromName(name: string, mime?: string): string {
  const match = /\.([a-zA-Z0-9]{1,8})(\?|#|$)/.exec(name);
  if (match) return "." + match[1].toLowerCase();
  if (mime === "audio/mp4" || mime === "audio/x-m4a") return ".m4a";
  if (mime === "audio/wav" || mime === "audio/x-wav") return ".wav";
  return ".mp3";
}

export function isImportedDoneSoundUri(uri: string): boolean {
  const dir = doneSoundDirUri();
  return dir != null && uri.startsWith(dir);
}

export function normalizeAudioFileUri(uri: string): string {
  const t = uri.trim();
  if (/^file:\/\//i.test(t)) return t;
  if (t.startsWith("/")) return `file://${t}`;
  return t;
}

function pickErrorIsCancel(e: unknown): boolean {
  const s = String(e);
  return (
    /cancel/i.test(s) ||
    /PickerCancelled/i.test(s) ||
    /FilePickingCancelled/i.test(s) ||
    /FilePickingCancelledException/i.test(s) ||
    /ECANCELLED/i.test(s) ||
    /user canceled/i.test(s)
  );
}

function failDetail(e: unknown): string | undefined {
  if (e instanceof Error && e.message) return e.message;
  const s = String(e);
  return s === "[object Object]" || s === "" ? undefined : s;
}

async function copyImportedAudio(
  fromUri: string,
  baseName: string,
  mime?: string,
): Promise<PickDoneSoundResult> {
  const normalized = normalizeAudioFileUri(fromUri);
  const dir = await ensureDoneSoundDir();
  if (!dir) {
    return {
      ok: false,
      reason: "import_failed",
      detail: "Could not create storage folder.",
    };
  }
  const ext = extFromName(baseName, mime);
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
  const dest = normalizeAudioFileUri(`${dir}${name}`);
  try {
    await copyAsync({ from: normalized, to: dest });
    const info = await getInfoAsync(dest);
    if (!info.exists) {
      return {
        ok: false,
        reason: "import_failed",
        detail: "Copy finished but file was missing.",
      };
    }
    return { ok: true, path: dest };
  } catch (e) {
    return {
      ok: false,
      reason: "import_failed",
      detail: failDetail(e),
    };
  }
}

async function pickViaExpoFile(): Promise<PickDoneSoundResult | NextToken> {
  const FsFile = await loadExpoFile();
  if (!FsFile?.pickFileAsync) return "next";
  try {
    const pickedRaw = await FsFile.pickFileAsync();
    const picked = Array.isArray(pickedRaw) ? pickedRaw[0] : pickedRaw;
    if (!picked) return { ok: false, reason: "canceled_or_empty" };
    return await copyImportedAudio(picked.uri, picked.name ?? "sound");
  } catch (e) {
    if (pickErrorIsCancel(e)) return { ok: false, reason: "canceled_or_empty" };
    return "next";
  }
}

async function pickViaDocumentPicker(): Promise<
  PickDoneSoundResult | NextToken
> {
  const DocumentPicker = await loadDocumentPicker();
  if (!DocumentPicker?.getDocumentAsync) return "next";
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        "audio/*",
        "audio/mpeg",
        "audio/mp3",
        "audio/mp4",
        "audio/x-m4a",
        "audio/m4a",
        "audio/x-wav",
        "audio/wav",
        "audio/x-aac",
        "audio/aac",
      ],
      copyToCacheDirectory: true,
      multiple: false,
      base64: false,
    });
    if (result.canceled || !result.assets?.length) {
      return { ok: false, reason: "canceled_or_empty" };
    }
    const asset = result.assets[0];
    return await copyImportedAudio(
      asset.uri,
      asset.name ?? "sound",
      asset.mimeType,
    );
  } catch (e) {
    if (pickErrorIsCancel(e)) return { ok: false, reason: "canceled_or_empty" };
    return {
      ok: false,
      reason: "import_failed",
      detail: failDetail(e),
    };
  }
}

function pickAudioOnWeb(): Promise<PickDoneSoundResult> {
  if (typeof document === "undefined") {
    return Promise.resolve({
      ok: false,
      reason: "native_unavailable",
      detail: "File choice needs a browser environment.",
    });
  }
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "audio/*,.mp3,.m4a,.wav,.aac,.opus,.ogg,.webm";
    let settled = false;
    const finish = (r: PickDoneSoundResult) => {
      if (settled) return;
      settled = true;
      window.removeEventListener("focus", onWindowFocus);
      input.remove();
      resolve(r);
    };
    const onWindowFocus = () => {
      window.setTimeout(() => {
        if (settled) return;
        if (!input.files?.length) {
          finish({ ok: false, reason: "canceled_or_empty" });
        }
      }, 480);
    };
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        finish({ ok: false, reason: "canceled_or_empty" });
        return;
      }
      const maxBytes = 8 * 1024 * 1024;
      if (file.size > maxBytes) {
        finish({
          ok: false,
          reason: "import_failed",
          detail: "Choose an audio file under 8 MB.",
        });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result;
        if (typeof result !== "string" || !result.startsWith("data:")) {
          finish({
            ok: false,
            reason: "import_failed",
            detail: "Could not read that file.",
          });
          return;
        }
        finish({ ok: true, path: result });
      };
      reader.onerror = () =>
        finish({
          ok: false,
          reason: "import_failed",
          detail: "Could not read that file.",
        });
      reader.readAsDataURL(file);
    };
    window.addEventListener("focus", onWindowFocus);
    document.body.appendChild(input);
    input.click();
  });
}

export async function pickAndImportDoneSound(): Promise<PickDoneSoundResult> {
  if (Platform.OS === "web") {
    return pickAudioOnWeb();
  }

  const fromFs = await pickViaExpoFile();
  if (fromFs !== "next") return fromFs;

  const fromDoc = await pickViaDocumentPicker();
  if (fromDoc !== "next") return fromDoc;

  return {
    ok: false,
    reason: "native_unavailable",
    detail:
      "Neither the new file picker nor the document picker is available. Update Expo Go in the App Store (same SDK as this project), or install a development build with expo run:ios from your Mac.",
  };
}

export async function deleteImportedDoneSound(uri: string): Promise<void> {
  try {
    const info = await getInfoAsync(uri);
    if (info.exists) await deleteAsync(uri, { idempotent: true });
  } catch {
    return;
  }
}
