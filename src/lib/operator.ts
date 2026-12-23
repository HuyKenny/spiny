// Name, address and company ID of the operator are not in this public repository:
// secret SPINY_PREVADZKOVATEL = {"MENO": "...", "ADRESA": "...", "ICO": "..."}
const who: Record<string, string> = JSON.parse(process.env.SPINY_PREVADZKOVATEL || '{}');
export const operator = (s: string) => s.replace(/%%(MENO|ADRESA|ICO)%%/g, (m, k) => who[k] ?? m);
