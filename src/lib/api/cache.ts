import { mutate } from "swr";

// `prefix` 자체와 `prefix?...` 형태만 매칭한다. detail 키(`prefix/<id>`)는 제외.
export function invalidateListByPrefix(prefix: string) {
  return mutate(
    (key) =>
      typeof key === "string" &&
      (key === prefix || key.startsWith(`${prefix}?`)),
    undefined,
    { revalidate: true },
  );
}
