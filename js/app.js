import { route, startRouter } from './router.js';
import { createNavbar } from './components/navbar.js';
import { toast } from './components/toast.js';
import home from './pages/home.js';
import explore from './pages/explore.js';
import search from './pages/search.js';
import schedule from './pages/schedule.js';
import detail from './pages/detail.js';
import watch from './pages/watch.js';
import library from './pages/library.js';

route('/', home, 'home');
route('/explore', explore, 'explore');
route('/search', search, 'search');
route('/schedule', schedule, 'schedule');
route('/anime/:slug', detail, 'explore');
route('/watch/:slug', watch, 'explore');
route('/library', library, 'library');

// Fallback poster: proxy gagal -> gambar pengganti (error tidak bubble, pakai capture).
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName === 'IMG' && img.hasAttribute('data-poster')) {
    img.removeAttribute('data-poster');
    img.src = 'assets/images/poster-fallback.svg';
  }
}, true);

const navbar = createNavbar();
document.body.append(navbar);
const rerender = startRouter(document.getElementById('app'), (id) => navbar.setActive(id));

addEventListener('offline', () => toast('Koneksi internet terputus'));
addEventListener('online', () => { toast('Kembali online'); if (!location.hash.startsWith('#/watch')) rerender(); });
