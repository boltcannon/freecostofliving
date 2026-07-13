import { cities } from '../data/cities';

const citySearchForm = document.getElementById('city-search-form') as HTMLFormElement | null;
const citySearchInput = document.getElementById('city-search') as HTMLInputElement | null;
const currencySelect = document.getElementById('global-currency') as HTMLSelectElement | null;
const mobileMenuButton = document.getElementById('mobile-menu-button') as HTMLButtonElement | null;
const mobileMenu = document.getElementById('mobile-menu') as HTMLElement | null;

const findCity = (value: string) =>
  cities.find((city) => city.name.toLowerCase() === String(value).trim().toLowerCase());

const openCityFromInput = () => {
  if (!citySearchInput) return;
  const city = findCity(citySearchInput.value);
  if (city) {
    window.location.href = `/cost-of-living/${city.slug}`;
  }
};

citySearchForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  openCityFromInput();
});

citySearchInput?.addEventListener('change', openCityFromInput);

const preferredCurrency = window.localStorage.getItem('preferredCurrency');
if (preferredCurrency && currencySelect) {
  currencySelect.value = preferredCurrency;
}

currencySelect?.addEventListener('change', () => {
  window.localStorage.setItem('preferredCurrency', currencySelect.value);
  window.dispatchEvent(new CustomEvent('preferred-currency-change', { detail: currencySelect.value }));
});

const setMobileMenu = (isOpen: boolean) => {
  if (!mobileMenuButton || !mobileMenu) return;
  mobileMenuButton.setAttribute('aria-expanded', String(isOpen));
  mobileMenu.hidden = !isOpen;
};

setMobileMenu(false);

mobileMenuButton?.addEventListener('click', () => {
  const isOpen = mobileMenuButton.getAttribute('aria-expanded') === 'true';
  setMobileMenu(!isOpen);
});

mobileMenu?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMobileMenu(false));
});

window.addEventListener('resize', () => {
  if (window.innerWidth >= 1024) {
    setMobileMenu(false);
  }
});
