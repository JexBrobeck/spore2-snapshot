// Sum lifetime treasury outlays (household-years) recorded on realms
// present at the observation endpoint. This is not a per-run delta.
function realmSpending(realms = []) {
  let total = 0;
  for (const realm of realms) {
    const categories = realm.spent;
    if (!categories || typeof categories !== 'object' || Array.isArray(categories)) continue;
    for (const amount of Object.values(categories)) {
      if (Number.isFinite(amount)) total += amount;
    }
  }
  return total;
}

module.exports = { realmSpending };
