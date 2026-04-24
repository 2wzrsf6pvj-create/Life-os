// Helpers partagés entre BooksTab et TrainingsTab (L'Atelier).

// ID stable et unique basé sur timestamp + jitter aléatoire.
// Millier de bits via `* 1000000 + random` → collision pratiquement impossible
// même pour des créations rapprochées dans la même milliseconde.
export const genLearningId = () => Date.now() * 1000000 + Math.floor(Math.random() * 999999);
