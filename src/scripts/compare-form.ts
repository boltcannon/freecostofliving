const compareForm = document.getElementById('compare-tool');

if (compareForm) {
  const cityOne = document.getElementById('compare-city-one') as HTMLSelectElement | null;
  const cityTwo = document.getElementById('compare-city-two') as HTMLSelectElement | null;
  const compareGo = document.getElementById('compare-go') as HTMLButtonElement | null;
  const compareStatus = document.getElementById('compare-status') as HTMLElement | null;
  const supportedPairs = new Set(['mumbai-vs-bengaluru']);

  const params = new URLSearchParams(window.location.search);
  const from = params.get('from');
  const to = params.get('to');

  if (from && cityOne) cityOne.value = from;
  if (to && cityTwo) cityTwo.value = to;

  compareGo?.addEventListener('click', () => {
    const a = cityOne?.value;
    const b = cityTwo?.value;
    const slug = [a, b].filter(Boolean).join('-vs-');

    if (slug && supportedPairs.has(slug)) {
      window.location.href = `/compare/${slug}`;
      return;
    }

    if (compareStatus) {
      compareStatus.textContent =
        a && b
          ? 'This MVP currently has a dedicated landing page only for Mumbai vs Bengaluru. The selectors stay useful for planning, but more comparison routes still need to be built.'
          : 'Choose two cities to continue.';
    }
  });
}
