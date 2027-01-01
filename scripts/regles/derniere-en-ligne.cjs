const ESSAIS = 4;
const PAUSE_MS = 5_000;

function derniereReussie(reponse) {
  const passage = reponse?.workflow_runs?.[0];
  if (passage?.conclusion !== "success" || !/^[0-9a-f]{40}$/.test(passage.head_sha)) {
    throw new Error("GitHub ne dit pas quel commit de main a été mis en ligne en dernier.");
  }
  return passage.head_sha;
}

async function demander(adresse, jeton) {
  const entetes = jeton === undefined ? {} : { Authorization: `Bearer ${jeton}` };
  const reponse = await fetch(adresse, { headers: entetes, signal: AbortSignal.timeout(20_000) });
  if (!reponse.ok) throw new Error(`GitHub répond ${String(reponse.status)}.`);
  return derniereReussie(await reponse.json());
}

async function principal() {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN } = process.env;
  const filtre = "branch=main&event=push&status=success&per_page=1";
  const adresse = `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/workflows/ci.yml/runs?${filtre}`;
  for (let essai = 1; ; essai += 1) {
    try {
      console.log(await demander(adresse, GITHUB_TOKEN));
      return;
    } catch (erreur) {
      console.error(`Essai ${String(essai)} : ${erreur.message}`);
      if (essai === ESSAIS) process.exit(1);
      await new Promise((suite) => setTimeout(suite, PAUSE_MS));
    }
  }
}

if (require.main === module) void principal();

module.exports = { derniereReussie };
