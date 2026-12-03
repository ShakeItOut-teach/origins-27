/**
 * La marque brouillée de l'adresse IP d'une visite (tâche R-142b, ADR 0054, section 5). Elle
 * sert à repérer deux cellules venues de la même adresse. L'adresse elle-même n'est jamais
 * gardée : la marque est une empreinte HMAC-SHA-256 faite avec une clé secrète à part
 * (`IP_MARK_KEY`), si bien qu'on ne peut pas la défaire en essayant toutes les adresses. Ni
 * l'adresse ni la marque ne vont dans un journal, une statistique ou une réponse (règles C-09,
 * B-16). Le calcul lui-même est celui de la plateforme (`crypto.subtle`), que la fonction
 * Supabase branche ici comme elle branche la base.
 */

/** Ce dont la marque a besoin de `crypto.subtle` : une clé HMAC-SHA-256, et une signature. */
export interface Signer {
  importKey(
    format: "raw",
    keyData: Uint8Array,
    algorithm: { readonly name: "HMAC"; readonly hash: "SHA-256" },
    extractable: false,
    keyUsages: readonly "sign"[],
  ): Promise<unknown>;
  sign(algorithm: "HMAC", key: unknown, data: Uint8Array): Promise<ArrayBuffer>;
}

/** Une adresse IPv4 ou IPv6 : des chiffres, des lettres de a à f, des points et des deux-points. */
const ADDRESS = /^[0-9a-fA-F:.]{2,45}$/;
/** Une clé : des signes simples (lettres, chiffres, quelques ponctuations), 16 au moins. */
const KEY = /^[\x21-\x7e]{16,256}$/;

/**
 * L'adresse lue dans `cf-connecting-ip` ; `null` si elle manque ou n'est pas une adresse.
 * Jamais `x-forwarded-for`, dont le premier élément peut être écrit par le client
 * (spécification R-142, partie 5.1). Que le relais de la plateforme remplace toujours un
 * `cf-connecting-ip` envoyé par le client reste à vérifier en ligne (partie 13) : tant que ce
 * n'est pas prouvé, la même IP ne fait partir aucune sanction automatique.
 */
export function addressFrom(header: string | null): string | null {
  if (header === null) return null;
  const address = header.trim();
  return ADDRESS.test(address) ? address : null;
}

/** Les octets d'un texte fait de signes simples (sur un octet chacun). */
function ascii(text: string): Uint8Array {
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * La marque de l'adresse : 64 signes hexadécimaux, toujours les mêmes pour la même clé ; `null`
 * si la clé n'a pas la forme attendue (aucune marque plutôt qu'une marque faible).
 */
export async function markOf(signer: Signer, key: string, address: string): Promise<string | null> {
  if (!KEY.test(key) || !ADDRESS.test(address)) return null;
  const secret = await signer.importKey(
    "raw",
    ascii(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await signer.sign("HMAC", secret, ascii(`ip:${address}`));
  return hex(new Uint8Array(signature));
}
