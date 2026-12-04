/** Colab exports are picked up from <project>/assets/methodology at dev and build time. */
const json = import.meta.glob("../../../assets/methodology/**/*.json", { eager: true, import: "default" });
const png = import.meta.glob("../../../assets/methodology/**/*.png", { eager: true, query: "?url", import: "default" });

const find = <T,>(files: Record<string, unknown>, path: string) =>
  Object.entries(files).find(([k]) => k.endsWith(`/methodology/${path}`))?.[1] as T | undefined;

export interface Table { columns: string[]; rows: (string | number)[][]; note?: string }
export const table = (path: string) => find<Table>(json, path);
export const image = (path: string) => find<string>(png, path);
