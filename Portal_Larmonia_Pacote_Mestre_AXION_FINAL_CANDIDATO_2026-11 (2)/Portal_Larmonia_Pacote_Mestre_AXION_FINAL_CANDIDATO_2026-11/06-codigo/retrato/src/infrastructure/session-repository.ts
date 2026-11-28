import type { PortalState } from "../domain/models.ts";
import { validForwardings } from "../domain/forwarding.ts";
export const STORAGE_KEY = "larmonia-integrated-v1";
export const BACKUP_KEY = "larmonia-before-next-v1";
interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export function decode(raw: string, defaults: PortalState): PortalState {
  const value: unknown = JSON.parse(raw);
  if (
    !value ||
    typeof value !== "object" ||
    !("schema" in value) ||
    value.schema !== 1
  )
    throw new Error(
      "Formato de dados não reconhecido. Seus registros não foram alterados.",
    );
  const s = value as PortalState;
  for (const key of ["supports", "lessons", "events", "notices"] as const)
    if (s[key] !== undefined && !Array.isArray(s[key]))
      throw new Error(
        "Os registros precisam de conferência antes da migração.",
      );
  if (
    s.supports?.some(
      (r) =>
        typeof r.id !== "string" ||
        typeof r.person !== "string" ||
        !Array.isArray(r.log) ||
        !Array.isArray(r.members) ||
        !Array.isArray(r.strategies),
    )
  )
    throw new Error(
      "Há um pedido em formato incompatível. Os dados originais foram mantidos.",
    );
  // Encaminhamentos (B2.2): lista opcional; sessões anteriores não a têm.
  if (!validForwardings(s.forwardings))
    throw new Error(
      "Os encaminhamentos estão em formato incompatível. Os dados originais foram mantidos.",
    );
  if (
    s.professor !== undefined &&
    (!s.professor ||
      typeof s.professor !== "object" ||
      Array.isArray(s.professor))
  )
    throw new Error("Dados do professor em formato incompatível.");
  return {
    ...structuredClone(defaults),
    ...s,
    professor: { ...structuredClone(defaults.professor), ...s.professor },
  };
}
export class SessionRepository {
  private storage: StoragePort;
  private defaults: PortalState;
  constructor(storage: StoragePort, defaults: PortalState) {
    this.storage = storage;
    this.defaults = defaults;
  }
  read(): PortalState {
    const raw = this.storage.getItem(STORAGE_KEY);
    return raw ? decode(raw, this.defaults) : structuredClone(this.defaults);
  }
  update(change: (state: PortalState) => PortalState): PortalState {
    const raw = this.storage.getItem(STORAGE_KEY);
    const current = raw
      ? decode(raw, this.defaults)
      : structuredClone(this.defaults);
    const next = change(current);
    if (next === current) return current;
    // Back up original bytes before the first write; failure aborts without overwriting.
    if (!this.storage.getItem(BACKUP_KEY))
      this.storage.setItem(BACKUP_KEY, raw || JSON.stringify(current));
    this.storage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  }
  exportRaw(): string {
    return this.storage.getItem(STORAGE_KEY) || JSON.stringify(this.defaults);
  }
}
