import { getSchedule } from '../api.js';
import { animeCard } from '../components/anime-card.js';
import { skeletonCards, errorState, stateBox } from '../components/skeleton.js';

const LABEL = {
  monday: 'Senin', tuesday: 'Selasa', wednesday: 'Rabu', thursday: 'Kamis',
  friday: 'Jumat', saturday: 'Sabtu', sunday: 'Minggu',
};

export default async function schedule(root, ctx) {
  root.innerHTML = `<header class="page-head"><h1>Jadwal Rilis</h1></header>
    <div class="tabs" role="group" aria-label="Pilih hari"></div>
    <div class="grid">${skeletonCards(8)}</div>`;
  const tabs = root.querySelector('.tabs');
  const grid = root.querySelector('.grid');
  try {
    const { days, flat } = await getSchedule({ signal: ctx.signal });
    if (ctx.signal.aborted) return;
    const draw = (items) => { grid.innerHTML = items.map((i) => animeCard(i)).join(''); };
    if (!days.length) {
      if (flat.length) draw(flat);
      else grid.replaceWith(stateBox('Jadwal kosong', 'API belum memberikan jadwal.'));
      return;
    }
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    let active = days.find((d) => d.day === today) || days[0];
    const select = (day) => {
      active = days.find((d) => d.day === day);
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.day === day));
      draw(active.items);
    };
    tabs.innerHTML = days.map((d) =>
      `<button type="button" class="chip" data-day="${d.day}">${LABEL[d.day]}${d.day === today ? ' • Hari ini' : ''}</button>`).join('');
    tabs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-day]');
      if (b) select(b.dataset.day);
    });
    select(active.day);
  } catch (err) {
    if (!ctx.signal.aborted) grid.replaceWith(errorState(err, () => schedule(root, ctx)));
  }
}
