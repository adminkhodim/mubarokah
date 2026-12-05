        // ==================== DASHBOARD ADMIN: CORE & NAVIGASI ====================
        function openAdminLoginModal() {
            const isUserAdmin = (typeof checkIsAdminLoggedIn === 'function') ? checkIsAdminLoggedIn() : isAdminLoggedIn;
            if (isUserAdmin) {
                if (typeof isAdminLoggedIn !== 'undefined') isAdminLoggedIn = true;
                if (window.innerWidth < 1024) {
                    if (typeof switchTab === 'function') switchTab('pengaturan');
                    return;
                }
                switchTab('admin');
                showAdminView('hub');
                renderAdminNewsList();
                renderAdminBannerList();
                loadAdminPPDBData();
                loadAdminStudentsData();
                return;
            }
            if (typeof openAdminAuthModal === 'function') {
                openAdminAuthModal();
                return;
            }
            showToast("Modul autentikasi admin belum siap.");
        }

        const ADMIN_TOKEN_KEY = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.storage && APP_CONFIG.storage.keys) ? APP_CONFIG.storage.keys.adminToken : "mubarokah_admin_token";
        const ADMIN_ROLE_KEY = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.storage && APP_CONFIG.storage.keys) ? APP_CONFIG.storage.keys.adminRole : "mubarokah_admin_role";
        const BANNER_CACHE_KEY = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.storage && APP_CONFIG.storage.keys) ? APP_CONFIG.storage.keys.bannerCache : "mubarokah_banner_cache";

        function closeAdminLoginModal() {
            if (typeof closeAdminAuthModal === 'function') {
                closeAdminAuthModal();
            }
            const activeTabEl = document.querySelector('.tab-content:not(.hidden)');
            const isUserAdmin = (typeof checkIsAdminLoggedIn === 'function') ? checkIsAdminLoggedIn() : isAdminLoggedIn;
            if (activeTabEl && activeTabEl.id === 'page-admin' && !isUserAdmin) {
                switchTab('beranda');
            }
        }

        function logoutAdmin() {
            isAdminLoggedIn = false;
            sessionStorage.removeItem(ADMIN_TOKEN_KEY);
            localStorage.removeItem(ADMIN_TOKEN_KEY);
            sessionStorage.removeItem(ADMIN_ROLE_KEY);
            localStorage.removeItem(ADMIN_ROLE_KEY);
            if (typeof ASNIdentity !== 'undefined' && typeof ASNIdentity.logout === 'function') {
                ASNIdentity.logout();
            }
            showToast("Keluar dari Mode Admin.");
            switchTab('beranda');
        }

        function toggleAdminUserDropdown(event) {
            if (event) {
                event.stopPropagation();
            }
            const dropdown = document.getElementById('admin-user-dropdown');
            const chevron = document.getElementById('admin-topbar-chevron');
            if (!dropdown) return;
            const isHidden = dropdown.classList.contains('hidden');
            if (isHidden) {
                dropdown.classList.remove('hidden');
                if (chevron) chevron.classList.add('rotate-180');
            } else {
                dropdown.classList.add('hidden');
                if (chevron) chevron.classList.remove('rotate-180');
            }
        }
        window.toggleAdminUserDropdown = toggleAdminUserDropdown;

        function closeAdminUserDropdown() {
            const dropdown = document.getElementById('admin-user-dropdown');
            const chevron = document.getElementById('admin-topbar-chevron');
            if (dropdown) dropdown.classList.add('hidden');
            if (chevron) chevron.classList.remove('rotate-180');
        }
        window.closeAdminUserDropdown = closeAdminUserDropdown;

        function openAdminProfileSettings() {
            if (typeof showAdminView === 'function') {
                showAdminView('users');
            }
            if (typeof showToast === 'function') {
                const username = document.getElementById('admin-topbar-username')?.innerText || 'Super Admin';
                showToast(`Profil Pengguna: ${username}`);
            }
        }
        window.openAdminProfileSettings = openAdminProfileSettings;

        document.addEventListener('click', function(e) {
            const wrapper = document.getElementById('admin-user-menu-wrapper');
            if (wrapper && !wrapper.contains(e.target)) {
                closeAdminUserDropdown();
            }
        });

        
        let adminSidebarCollapsed = false;
        function toggleAdminSidebar() {
            adminSidebarCollapsed = !adminSidebarCollapsed;
            const sidebar = document.getElementById('admin-sidebar');
            const icon = document.getElementById('admin-sidebar-icon');
            const texts = document.querySelectorAll('.sidebar-text');
            
            if (adminSidebarCollapsed) {
                sidebar.classList.remove('w-64');
                sidebar.classList.add('w-16');
                icon.classList.add('rotate-180');
                texts.forEach(el => {
                    el.classList.add('opacity-0', 'invisible', 'w-0');
                    el.classList.remove('opacity-100');
                });
            } else {
                sidebar.classList.remove('w-16');
                sidebar.classList.add('w-64');
                icon.classList.remove('rotate-180');
                texts.forEach(el => {
                    el.classList.remove('opacity-0', 'invisible', 'w-0');
                    el.classList.add('opacity-100');
                });
            }
        }
        window.toggleAdminSidebar = toggleAdminSidebar;

        // ==================== DASHBOARD ADMIN: ACCORDION NAVIGATION ====================
        const ADMIN_VIEW_META = {
            'hub': { group: null, category: '', title: 'Dashboard Utama' },
            'santri': { group: 'kesiswaan', category: 'Kesantrian', title: 'Data Santri' },
            'wali': { group: 'kesiswaan', category: 'Kesantrian', title: 'Data Wali Santri' },
            'presensi': { group: 'kesiswaan', category: 'Kesantrian', title: 'Presensi Kegiatan' },
            'ppdb': { group: 'kesiswaan', category: 'Kesantrian', title: 'Data Pendaftar PPDB' },
            'unit-kegiatan': { group: 'kesiswaan', category: 'Kesantrian', title: 'Unit Kegiatan Santri (UKS)' },
            'jadwal-kegiatan': { group: 'kesiswaan', category: 'Kesantrian', title: 'Manajemen Jadwal Kegiatan' },
            'alumni': { group: 'kesiswaan', category: 'Kesantrian', title: 'Rekapitulasi Data Alumni' },
            'program': { group: 'kesiswaan', category: 'Kesantrian', title: 'Manajemen Program' },
            'pegawai': { group: 'sdm', category: 'Kepegawaian', title: 'Data Pegawai & Asatidz' },
            'tahfidz': { group: 'kesiswaan', category: 'Akademik', title: 'Tahfidz Al-Qur\'an' },
            'tpq': { group: 'kesiswaan', category: 'Akademik', title: 'TPQ Yanbu\'a' },
            'sorogan': { group: 'kesiswaan', category: 'Akademik', title: 'Sorogan Al-Qur\'an' },
            'madin': { group: 'kesiswaan', category: 'Akademik', title: 'Madrasah Diniyah' },
            'users': { group: 'sdm', category: 'Pengguna & SDM', title: 'Manajemen Pengguna' },
            'roles': { group: 'sdm', category: 'Pengguna & SDM', title: 'Manajemen Peran (Role)' },
            'berita': { group: 'konten', category: 'Konten & Publikasi', title: 'Manajemen Berita' },
            'banner': { group: 'konten', category: 'Konten & Publikasi', title: 'Banner Slider' },
            'galeri': { group: 'konten', category: 'Konten & Publikasi', title: 'Manajemen Galeri' },
            'notifikasi': { group: 'konten', category: 'Konten & Publikasi', title: 'Manajemen Notifikasi' },
            'profil-lembaga': { group: 'kelembagaan', category: 'Kelembagaan & Pengaturan', title: 'Profil & Kepengurusan' },
            'pengaturan': { group: 'kelembagaan', category: 'Kelembagaan & Pengaturan', title: 'Tautan & Sosmed' },
            'keuangan': { group: 'keuangan', category: 'Keuangan', title: 'Keuangan Santri' },
            'akuntansi': { group: 'akuntansi', category: 'Akuntansi', title: 'Akuntansi & Buku Kas' }
        };

        // ==================== ADMIN QUICK SEARCH FINDER & SHORTCUT (Alt+F / Ctrl+K) ====================
        const ADMIN_SEARCH_MODULES = [
            { view: 'hub', name: 'Dashboard Utama', category: 'Ringkasan', icon: 'fa-gauge-high' },
            { view: 'santri', name: 'Data Santri', category: 'Kesantrian', icon: 'fa-id-card-clip' },
            { view: 'presensi', name: 'Presensi Kegiatan', category: 'Kesantrian', icon: 'fa-clipboard-user' },
            { view: 'ppdb', name: 'Data Pendaftar PPDB', category: 'Kesantrian', icon: 'fa-user-graduate' },
            { view: 'unit-kegiatan', name: 'Unit Kegiatan (UKS)', category: 'Kesantrian', icon: 'fa-people-roof' },
            { view: 'jadwal-kegiatan', name: 'Jadwal Kegiatan', category: 'Kesantrian', icon: 'fa-calendar-check' },
            { view: 'alumni', name: 'Rekap Alumni', category: 'Kesantrian', icon: 'fa-user-graduate' },
            { view: 'program', name: 'Manajemen Program', category: 'Kesantrian', icon: 'fa-graduation-cap' },
            { view: 'pegawai', name: 'Data Pegawai & Asatidz', category: 'Kepegawaian', icon: 'fa-user-tie' },
            { view: 'tahfidz', name: 'Tahfidz Al-Qur\'an', category: 'Akademik', icon: 'fa-book-quran' },
            { view: 'tpq', name: 'TPQ Yanbu\'a', category: 'Akademik', icon: 'fa-book-open-reader' },
            { view: 'sorogan', name: 'Sorogan Al-Qur\'an', category: 'Akademik', icon: 'fa-book-bookmark' },
            { view: 'madin', name: 'Madrasah Diniyah', category: 'Akademik', icon: 'fa-school' },
            // Kategori Keuangan (Front-Office & Transaksi Santri)
            { view: 'keuangan', tab: 'pos', name: 'Kasir Cepat (POS)', category: 'Keuangan', icon: 'fa-cash-register' },
            { view: 'keuangan', tab: 'tagihan', name: 'Tagihan Santri', category: 'Keuangan', icon: 'fa-file-invoice-dollar' },
            { view: 'keuangan', tab: 'verifikasi', name: 'Verifikasi Transfer', category: 'Keuangan', icon: 'fa-receipt' },
            { view: 'keuangan', tab: 'broadcast', name: 'WhatsApp Billing', category: 'Keuangan', icon: 'fa-whatsapp' },
            { view: 'keuangan', tab: 'tabungan', name: 'Uang Saku & Tabungan', category: 'Keuangan', icon: 'fa-wallet' },
            { view: 'keuangan', tab: 'kantin', name: 'Kantin Cashless', category: 'Keuangan', icon: 'fa-utensils' },
            // Kategori Akuntansi (Back-Office & Tata Kelola Pembukuan)
            { view: 'akuntansi', tab: 'transaksi', name: 'Buku Kas Masuk', category: 'Akuntansi', icon: 'fa-vault' },
            { view: 'akuntansi', tab: 'pengeluaran', name: 'Kas Keluar (Beban)', category: 'Akuntansi', icon: 'fa-arrow-trend-down' },
            { view: 'akuntansi', tab: 'tutup-kasir', name: 'Tutup Kasir Harian', category: 'Akuntansi', icon: 'fa-calendar-check' },
            { view: 'akuntansi', tab: 'laporan', name: 'Laporan Arus Kas', category: 'Akuntansi', icon: 'fa-file-lines' },
            { view: 'akuntansi', tab: 'analytics', name: 'Executive Analytics', category: 'Akuntansi', icon: 'fa-chart-pie' },
            { view: 'akuntansi', tab: 'tarif', name: 'Master Pos & Tarif', category: 'Akuntansi', icon: 'fa-tags' },
            { view: 'berita', name: 'Manajemen Berita', category: 'Portal & Publikasi', icon: 'fa-newspaper' },
            { view: 'banner', name: 'Banner Slider', category: 'Portal & Publikasi', icon: 'fa-images' },
            { view: 'galeri', name: 'Manajemen Galeri', category: 'Portal & Publikasi', icon: 'fa-camera-retro' },
            { view: 'notifikasi', name: 'Notifikasi Broadcast', category: 'Portal & Publikasi', icon: 'fa-bell' },
            { view: 'profil-lembaga', name: 'Profil & Kepengurusan', category: 'Sistem & Hak Akses', icon: 'fa-building-columns' },
            { view: 'pengaturan', name: 'Tautan & Sosmed', category: 'Sistem & Hak Akses', icon: 'fa-share-nodes' },
            { view: 'users', name: 'Manajemen Pengguna', category: 'Sistem & Hak Akses', icon: 'fa-users-gear' },
            { view: 'roles', name: 'Manajemen Peran (RBAC)', category: 'Sistem & Hak Akses', icon: 'fa-shield-halved' }
        ];

        function handleAdminQuickSearch(query) {
            const dropdown = document.getElementById('admin-quick-search-dropdown');
            if (!dropdown) return;
            
            const q = (query || '').trim().toLowerCase();
            const currentRole = (typeof ASNIdentity !== 'undefined' && ASNIdentity.currentRole) || 
                                sessionStorage.getItem('mubarokah_admin_role') || 'SUPER_ADMIN';
            
            const filtered = ADMIN_SEARCH_MODULES.filter(item => {
                if (item.view !== 'hub' && typeof isModuleAllowedForRole === 'function') {
                    if (!isModuleAllowedForRole(item.view, currentRole)) return false;
                }
                if (!q) return true;
                return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
            });

            if (filtered.length === 0) {
                dropdown.innerHTML = `<div class="p-3 text-xs text-slate-400 dark:text-slate-500 text-center">Tidak ada modul yang cocok</div>`;
                dropdown.classList.remove('hidden');
                return;
            }

            dropdown.innerHTML = filtered.map(item => `
                <button type="button" onclick="selectAdminQuickSearchResult('${item.view}', '${item.tab || ''}')" class="w-full flex items-center justify-between px-3.5 py-2.5 hover:bg-emerald-50/70 dark:hover:bg-slate-750 text-left transition group">
                    <div class="flex items-center gap-2.5">
                        <i class="fa-solid ${item.icon} text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 text-xs w-4 text-center"></i>
                        <span class="text-xs font-semibold text-slate-700 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">${item.name}</span>
                    </div>
                    <span class="text-[10px] text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">${item.category}</span>
                </button>
            `).join('');
            dropdown.classList.remove('hidden');
        }

        function selectAdminQuickSearchResult(viewName, tabName) {
            const dropdown = document.getElementById('admin-quick-search-dropdown');
            const input = document.getElementById('admin-quick-search-input');
            if (dropdown) dropdown.classList.add('hidden');
            if (input) input.value = '';
            showAdminView(viewName, tabName);
        }

        // Event listener klik di luar untuk menutup dropdown search
        document.addEventListener('click', function(e) {
            const dropdown = document.getElementById('admin-quick-search-dropdown');
            const searchInput = document.getElementById('admin-quick-search-input');
            if (dropdown && !dropdown.contains(e.target) && e.target !== searchInput) {
                dropdown.classList.add('hidden');
            }
        });

        // Shortcut keyboard Alt+F atau Ctrl+K untuk focus search input
        document.addEventListener('keydown', function(e) {
            if ((e.altKey && (e.key === 'f' || e.key === 'F')) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) {
                const searchInput = document.getElementById('admin-quick-search-input');
                const pageAdmin = document.getElementById('page-admin');
                if (searchInput && pageAdmin && !pageAdmin.classList.contains('hidden')) {
                    e.preventDefault();
                    searchInput.focus();
                    handleAdminQuickSearch(searchInput.value);
                }
            }
        });

        // Live Real-Time Clock (WIB) & Live Timestamp
        let adminTopbarClockTimer = null;
        function updateAdminTopbarClock() {
            const clockEl = document.getElementById('admin-topbar-clock');
            const liveTimestampEl = document.getElementById('admin-hub-live-timestamp');
            const now = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            const timeStr = `${pad(now.getHours())}.${pad(now.getMinutes())}.${pad(now.getSeconds())}`;
            
            if (clockEl) {
                clockEl.textContent = `${timeStr} WIB`;
            }
            if (liveTimestampEl) {
                const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
                const dayName = days[now.getDay()];
                const monthName = months[now.getMonth()];
                liveTimestampEl.textContent = `WIB (UTC+7) • ${dayName}, ${now.getDate()} ${monthName} ${now.getFullYear()} • ${timeStr}`;
            }

            const latencyEl = document.getElementById('admin-topbar-latency');
            if (latencyEl) {
                if (Math.random() < 0.25) {
                    const ms = 28 + Math.floor(Math.random() * 9);
                    latencyEl.textContent = `${ms}ms`;
                }
            }
        }

        function initAdminTopbarClock() {
            updateAdminTopbarClock();
            if (!adminTopbarClockTimer) {
                adminTopbarClockTimer = setInterval(updateAdminTopbarClock, 1000);
            }
        }
        window.initAdminTopbarClock = initAdminTopbarClock;
        window.updateAdminTopbarClock = updateAdminTopbarClock;

        // Auto-run immediately and on DOM events
        initAdminTopbarClock();
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initAdminTopbarClock);
        }
        window.addEventListener('load', initAdminTopbarClock);

        // ==================== OVERALL DATA & BIOMETRIC ANALYTICS CONTROLS ====================
        let currentAdminAnalyticsRange = '7d';

        const ADMIN_ANALYTICS_DATASETS = {
            'today': {
                label: 'Hari Ini',
                badge: 'Today',
                avgLabel: 'Total 204 Presensi Terverifikasi Hari Ini',
                overallRate: '99.2%',
                breakdown: { tepat: '52.4%', lembur: '30.1%', cuti: '17.5%' },
                donut: { tepat: 197.5, lembur: 113.4, cuti: 66.0, offsetLembur: -200, offsetCuti: -315 },
                columns: [
                    { label: 'Subuh 04:30', santri: 138, asatidz: 21, total: 159 },
                    { label: 'Dhuha 07:30', santri: 140, asatidz: 20, total: 160 },
                    { label: 'Dzuhur 12:00', santri: 139, asatidz: 21, total: 160 },
                    { label: 'Ashar 15:30', santri: 140, asatidz: 21, total: 161, peak: true },
                    { label: 'Maghrib 18:00', santri: 140, asatidz: 21, total: 161 },
                    { label: 'Isya 19:30', santri: 139, asatidz: 20, total: 159 }
                ]
            },
            '7d': {
                label: '7 Hari Terakhir',
                badge: 'Last 7 days',
                avgLabel: 'Rata-rata 317 Presensi/Hari',
                overallRate: '98.5%',
                breakdown: { tepat: '46.3%', lembur: '32.6%', cuti: '22.1%' },
                donut: { tepat: 174.5, lembur: 122.9, cuti: 75.0, offsetLembur: -180, offsetCuti: -305 },
                columns: [
                    { label: '05-18', santri: 180, asatidz: 35, total: 215 },
                    { label: '05-19', santri: 210, asatidz: 40, total: 250 },
                    { label: '05-20', santri: 200, asatidz: 38, total: 238 },
                    { label: '05-21', santri: 260, asatidz: 48, total: 308, peak: true },
                    { label: '05-22', santri: 215, asatidz: 42, total: 257 },
                    { label: '05-23', santri: 190, asatidz: 36, total: 226 },
                    { label: '05-24', santri: 170, asatidz: 32, total: 202 }
                ]
            },
            '30d': {
                label: '30 Hari Terakhir',
                badge: 'Last 30 days',
                avgLabel: 'Rata-rata 331 Presensi/Hari',
                overallRate: '98.8%',
                breakdown: { tepat: '48.7%', lembur: '31.2%', cuti: '20.1%' },
                donut: { tepat: 183.5, lembur: 117.6, cuti: 75.8, offsetLembur: -185, offsetCuti: -305 },
                columns: [
                    { label: 'Pekan 1', santri: 285, asatidz: 44, total: 329 },
                    { label: 'Pekan 2', santri: 310, asatidz: 46, total: 356 },
                    { label: 'Pekan 3', santri: 335, asatidz: 49, total: 384, peak: true },
                    { label: 'Pekan 4', santri: 320, asatidz: 45, total: 365 },
                    { label: 'Pekan 5', santri: 305, asatidz: 43, total: 348 }
                ]
            },
            '90d': {
                label: '90 Hari Terakhir',
                badge: 'Last 90 days',
                avgLabel: 'Rata-rata 324 Presensi/Hari',
                overallRate: '97.9%',
                breakdown: { tepat: '45.8%', lembur: '33.5%', cuti: '20.7%' },
                donut: { tepat: 172.6, lembur: 126.2, cuti: 78.0, offsetLembur: -175, offsetCuti: -303 },
                columns: [
                    { label: 'Bulan ke-1', santri: 290, asatidz: 42, total: 332 },
                    { label: 'Bulan ke-2', santri: 330, asatidz: 48, total: 378, peak: true },
                    { label: 'Bulan ke-3', santri: 315, asatidz: 45, total: 360 }
                ]
            },
            'all': {
                label: 'Semua Periode',
                badge: 'All time',
                avgLabel: 'Rata-rata 328 Presensi/Hari (Akumulatif)',
                overallRate: '98.4%',
                breakdown: { tepat: '47.2%', lembur: '32.1%', cuti: '20.7%' },
                donut: { tepat: 177.9, lembur: 121.0, cuti: 78.0, offsetLembur: -180, offsetCuti: -302 },
                columns: [
                    { label: 'Semester 1', santri: 310, asatidz: 44, total: 354 },
                    { label: 'Semester 2', santri: 335, asatidz: 48, total: 383, peak: true },
                    { label: 'Semester 3', santri: 325, asatidz: 46, total: 371 },
                    { label: 'Semester 4', santri: 340, asatidz: 49, total: 389 }
                ]
            }
        };

        function renderAdminAnalyticsChart(rangeKey) {
            const data = ADMIN_ANALYTICS_DATASETS[rangeKey] || ADMIN_ANALYTICS_DATASETS['7d'];
            
            // 1. Update Range Badge Label di Header Grafik
            const rangeBadge = document.getElementById('admin-analytics-chart-range-label');
            if (rangeBadge) {
                rangeBadge.textContent = data.badge;
            }

            // 2. Update Footer Average Label
            const avgLabel = document.getElementById('admin-attendance-avg-label');
            if (avgLabel) {
                avgLabel.textContent = data.avgLabel;
            }

            // 3. Update SVG Stacked Rounded Bars
            const barsGroup = document.getElementById('admin-attendance-bars-group');
            if (barsGroup && Array.isArray(data.columns)) {
                const totalBars = data.columns.length;
                const plotStartX = 50;
                const plotEndX = 510;
                const availableWidth = plotEndX - plotStartX;
                const colWidth = 20;
                const step = totalBars > 1 ? availableWidth / totalBars : availableWidth / 2;
                
                // SVG coordinate reference: y=135 is baseline (0), max reference 400
                const baseLineY = 135;
                const maxHeightPx = 115;
                const scaleUnit = maxHeightPx / 400;

                let barsHtml = '';
                data.columns.forEach((col, idx) => {
                    const cx = plotStartX + (idx * step) + (step / 2);
                    const barX = Math.round(cx - (colWidth / 2));
                    const textX = Math.round(cx);

                    // Height calculation
                    const santriH = Math.max(14, Math.round(col.santri * scaleUnit));
                    const asatidzH = Math.max(8, Math.round(col.asatidz * scaleUnit));
                    const santriY = baseLineY - santriH;
                    const asatidzY = santriY - asatidzH;

                    const isPeak = !!col.peak;
                    const labelColorClass = isPeak ? 'fill-sky-600 dark:fill-sky-400 font-bold' : 'fill-slate-400 group-hover:fill-sky-500 font-medium';

                    barsHtml += `
                        <g class="cursor-pointer group">
                            <title>${col.label}: ${col.santri} Santri, ${col.asatidz} Asatidz (Total: ${col.total || (col.santri + col.asatidz)})${isPeak ? ' [Puncak]' : ''}</title>
                            <rect x="${barX}" y="${santriY}" width="${colWidth}" height="${santriH}" rx="6" fill="#38bdf8" class="group-hover:opacity-90 transition-all duration-300"/>
                            <rect x="${barX}" y="${asatidzY}" width="${colWidth}" height="${asatidzH}" rx="6" fill="#fb923c" class="group-hover:opacity-90 transition-all duration-300"/>
                            <text x="${textX}" y="152" text-anchor="middle" class="text-[10px] ${labelColorClass} transition-colors">${col.label}</text>
                        </g>
                    `;
                });
                barsGroup.innerHTML = barsHtml;
            }

            // 4. Update Donut Ring Chart & Metrics
            const donutCircleTepat = document.getElementById('admin-donut-segment-tepat');
            const donutCircleLembur = document.getElementById('admin-donut-segment-lembur');
            const donutCircleCuti = document.getElementById('admin-donut-segment-cuti');
            const donutPercentText = document.getElementById('admin-donut-percent-text');
            const donutBkTepat = document.getElementById('admin-donut-breakdown-tepat');
            const donutBkLembur = document.getElementById('admin-donut-breakdown-lembur');
            const donutBkCuti = document.getElementById('admin-donut-breakdown-cuti');

            if (donutPercentText) donutPercentText.textContent = data.overallRate;
            if (donutBkTepat) donutBkTepat.textContent = data.breakdown.tepat;
            if (donutBkLembur) donutBkLembur.textContent = data.breakdown.lembur;
            if (donutBkCuti) donutBkCuti.textContent = data.breakdown.cuti;

            if (data.donut) {
                if (donutCircleTepat) {
                    donutCircleTepat.setAttribute('stroke-dasharray', `${data.donut.tepat} 376.99`);
                }
                if (donutCircleLembur) {
                    donutCircleLembur.setAttribute('stroke-dasharray', `${data.donut.lembur} 376.99`);
                    donutCircleLembur.setAttribute('stroke-dashoffset', String(data.donut.offsetLembur || -180));
                }
                if (donutCircleCuti) {
                    donutCircleCuti.setAttribute('stroke-dasharray', `${data.donut.cuti} 376.99`);
                    donutCircleCuti.setAttribute('stroke-dashoffset', String(data.donut.offsetCuti || -305));
                }
            }
        }

        function setAdminAnalyticsTimeRange(btnEl, rangeKey) {
            currentAdminAnalyticsRange = rangeKey;
            
            // Update active pill UI styling
            const pills = document.querySelectorAll('.admin-time-pill');
            pills.forEach(p => {
                p.classList.remove('active', 'bg-sky-500', 'text-white', 'font-bold', 'shadow-xs');
                p.classList.add('text-slate-500', 'dark:text-slate-400');
            });

            const targetBtn = btnEl || document.querySelector(`.admin-time-pill[data-range="${rangeKey}"]`);
            if (targetBtn) {
                targetBtn.classList.add('active', 'bg-sky-500', 'text-white', 'font-bold', 'shadow-xs');
                targetBtn.classList.remove('text-slate-500', 'dark:text-slate-400');
            }

            renderAdminAnalyticsChart(rangeKey);

            const data = ADMIN_ANALYTICS_DATASETS[rangeKey];
            const label = data ? data.label : rangeKey;
            if (typeof showToast === 'function') {
                showToast(`Rentang analitik disesuaikan: ${label}`);
            }
        }

        function refreshAdminAnalyticsData() {
            const refreshBtn = document.getElementById('admin-analytics-refresh-btn');
            const icon = refreshBtn ? refreshBtn.querySelector('i') : null;

            if (icon) {
                icon.classList.add('animate-spin');
            }

            setTimeout(() => {
                if (icon) {
                    icon.classList.remove('animate-spin');
                }
                if (typeof applyAdminRoleVisibility === 'function') {
                    const currentRole = (typeof ASNIdentity !== 'undefined' && ASNIdentity.currentRole) || 
                                        sessionStorage.getItem('mubarokah_admin_role') || 'SUPER_ADMIN';
                    applyAdminRoleVisibility(currentRole);
                }
                renderAdminAnalyticsChart(currentAdminAnalyticsRange || '7d');
                triggerAdminHubStaggerAnimation();
                if (typeof showToast === 'function') {
                    showToast('Data analitik biometrik & KPI telah diperbarui realtime.');
                }
            }, 600);
        }

        function triggerAdminHubStaggerAnimation() {
            const hub = document.getElementById('admin-menu-hub');
            if (!hub) return;
            const animatedElements = hub.querySelectorAll('.animate-fade-in-up');
            animatedElements.forEach(el => {
                el.classList.remove('animate-fade-in-up');
                void el.offsetWidth;
                el.classList.add('animate-fade-in-up');
            });
        }

        // Inisialisasi render grafik default
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                renderAdminAnalyticsChart('7d');
            });
        } else {
            renderAdminAnalyticsChart('7d');
        }

        window.handleAdminQuickSearch = handleAdminQuickSearch;
        window.selectAdminQuickSearchResult = selectAdminQuickSearchResult;
        window.initAdminTopbarClock = initAdminTopbarClock;
        window.setAdminAnalyticsTimeRange = setAdminAnalyticsTimeRange;
        window.renderAdminAnalyticsChart = renderAdminAnalyticsChart;
        window.refreshAdminAnalyticsData = refreshAdminAnalyticsData;
        window.triggerAdminHubStaggerAnimation = triggerAdminHubStaggerAnimation;
        window.ADMIN_ANALYTICS_DATASETS = ADMIN_ANALYTICS_DATASETS;

        /**
         * Navigasi Kembali Cerdas untuk Header Mobile Admin
         */
        function backFromAdminMobileNav() {
            if (typeof switchTab === 'function') {
                switchTab('pengaturan');
            }
        }
        window.backFromAdminMobileNav = backFromAdminMobileNav;

        function toggleAdminAccordion(groupId, forceOpen) {
            if (adminSidebarCollapsed) {
                toggleAdminSidebar();
            }

            if (!groupId) {
                // Tutup seluruh accordion bila di halaman hub
                document.querySelectorAll('.admin-submenu').forEach(sub => sub.classList.add('hidden'));
                document.querySelectorAll('.admin-chevron').forEach(chev => chev.classList.remove('rotate-180'));
                document.querySelectorAll('.admin-accordion-btn').forEach(btn => {
                    btn.classList.remove('bg-slate-100/80', 'font-bold', 'text-brand-700');
                });
                return;
            }

            const targetSubmenu = document.getElementById('admin-submenu-' + groupId);
            const targetChevron = document.getElementById('admin-chevron-' + groupId);
            const targetHeader = document.getElementById('admin-accordion-header-' + groupId);
            if (!targetSubmenu) return;

            const isCurrentlyHidden = targetSubmenu.classList.contains('hidden');
            const shouldOpen = (forceOpen !== undefined) ? forceOpen : isCurrentlyHidden;

            // Tutup grup accordion lain (strict accordion agar sidebar selalu rapi)
            document.querySelectorAll('.admin-submenu').forEach(sub => {
                if (sub !== targetSubmenu) sub.classList.add('hidden');
            });
            document.querySelectorAll('.admin-chevron').forEach(chev => {
                if (chev !== targetChevron) chev.classList.remove('rotate-180');
            });
            document.querySelectorAll('.admin-accordion-btn').forEach(btn => {
                if (btn !== targetHeader) {
                    btn.classList.remove('bg-slate-100/80', 'font-bold', 'text-brand-700');
                }
            });

            if (shouldOpen) {
                targetSubmenu.classList.remove('hidden');
                if (targetChevron) targetChevron.classList.add('rotate-180');
                if (targetHeader) targetHeader.classList.add('font-bold', 'text-brand-700');
            } else {
                targetSubmenu.classList.add('hidden');
                if (targetChevron) targetChevron.classList.remove('rotate-180');
                if (targetHeader) targetHeader.classList.remove('font-bold', 'text-brand-700');
            }
        }
        window.toggleAdminAccordion = toggleAdminAccordion;

        // Toggle Expand / Collapse per kelompok menu sidebar
        function toggleAdminMenuGroup(headerBtn) {
            if (!headerBtn) return;
            const group = headerBtn.closest('.admin-menu-group');
            if (!group) return;
            const list = group.querySelector('ul');
            const arrow = headerBtn.querySelector('.menu-group-arrow');
            if (!list) return;

            const isHidden = list.classList.contains('hidden');
            if (isHidden) {
                list.classList.remove('hidden');
                if (arrow) arrow.classList.remove('-rotate-90');
            } else {
                list.classList.add('hidden');
                if (arrow) arrow.classList.add('-rotate-90');
            }
        }
        window.toggleAdminMenuGroup = toggleAdminMenuGroup;

        function showAdminView(viewName, subTab) {
            // Pada layar ponsel (< 1024px), jika ingin membuka hub, langsung alihkan ke Pusat Kontrol Tab Pengaturan
            if (window.innerWidth < 1024 && (!viewName || viewName === 'hub')) {
                if (typeof switchTab === 'function') {
                    switchTab('pengaturan');
                    return;
                }
            }

            // Guard Otorisasi Peran RBAC: Cegah navigasi ke modul yang tidak diizinkan
            if (viewName && viewName !== 'hub') {
                if (typeof isModuleAllowedForRole === 'function' && !isModuleAllowedForRole(viewName)) {
                    const fallbackMeta = ADMIN_VIEW_META[viewName] || {};
                    if (typeof showToast === 'function') {
                        showToast(`⛔ Akses Terbatas: Peran Anda tidak memiliki izin untuk modul ${fallbackMeta.title || viewName}.`);
                    }
                    if (window.innerWidth < 1024) {
                        if (typeof switchTab === 'function') switchTab('pengaturan');
                        return;
                    }
                    viewName = 'hub';
                }
            }

            const meta = ADMIN_VIEW_META[viewName] || ADMIN_VIEW_META['hub'];

            // Update Sidebar Active state
            document.querySelectorAll('.admin-nav-item').forEach(btn => {
                let isActive = false;
                if (btn.dataset.view === viewName) {
                    if (viewName === 'keuangan') {
                        const targetTab = subTab || (typeof ASNKeuangan !== 'undefined' && ASNKeuangan.activeTab) || 'pos';
                        isActive = (!btn.dataset.tab || btn.dataset.tab === targetTab);
                    } else if (viewName === 'akuntansi') {
                        const targetAkunTab = subTab || (typeof ASNKeuangan !== 'undefined' && ASNKeuangan.activeAkuntansiTab) || 'transaksi';
                        isActive = (!btn.dataset.tab || btn.dataset.tab === targetAkunTab);
                    } else {
                        isActive = true;
                    }
                }

                if (isActive) {
                    btn.classList.add('active');
                    btn.classList.remove('text-brand-700', 'bg-brand-50', 'text-slate-500');
                    const parentGroup = btn.closest('.admin-menu-group');
                    if (parentGroup) {
                        const list = parentGroup.querySelector('ul');
                        const arrow = parentGroup.querySelector('.menu-group-arrow');
                        if (list && list.classList.contains('hidden')) {
                            list.classList.remove('hidden');
                            if (arrow) arrow.classList.remove('-rotate-90');
                        }
                    }
                } else {
                    btn.classList.remove('active', 'text-brand-700', 'bg-brand-50');
                }
            });

            // Accordion auto-expand & sync
            if (meta.group) {
                toggleAdminAccordion(meta.group, true);
            } else {
                toggleAdminAccordion(null, false);
            }

            // Update Mobile Admin Header Bar
            const mobBackText = document.getElementById('admin-mobile-back-text');
            const mobHeaderBadge = document.getElementById('admin-mobile-header-badge');
            if (mobBackText && mobHeaderBadge) {
                if (viewName === 'hub') {
                    mobBackText.textContent = 'Kembali ke Pengaturan';
                    mobHeaderBadge.textContent = 'Pusat Kontrol';
                } else {
                    mobBackText.textContent = 'Dashboard Hub';
                    mobHeaderBadge.textContent = meta.title || 'Panel Layanan';
                }
            }

            // Update Topbar Breadcrumb & Sidebar Active state
            const breadcrumbEl = document.getElementById('admin-topbar-breadcrumb') || document.getElementById('admin-topbar-breadcrumb-title');
            if (breadcrumbEl) {
                const viewLabels = {
                    'hub': 'Dashboard Utama',
                    'tahfidz': 'Tahfidz Qur\'an',
                    'tpq': 'TPQ Yanbu\'a',
                    'sorogan': 'Sorogan Al-Qur\'an',
                    'madin': 'Madrasah Diniyah',
                    'presensi': 'Presensi Kegiatan',
                    'santri': 'Data Santri',
                    'wali': 'Data Wali Santri & Keluarga',
                    'ppdb': 'Pendaftar PPDB',
                    'unit-kegiatan': 'Unit Kegiatan (UKS)',
                    'jadwal-kegiatan': 'Jadwal Kegiatan',
                    'alumni': 'Rekap Alumni',
                    'program': 'Manajemen Program',
                    'pegawai': 'Data Pegawai & Asatidz',
                    'keaktifan-asatidz': 'Keaktifan Asatidz',
                    'berita': 'Manajemen Berita',
                    'banner': 'Banner Slider',
                    'galeri': 'Manajemen Galeri',
                    'profil-lembaga': 'Profil & Kepengurusan',
                    'pengaturan': 'Tautan & Sosmed',
                    'users': 'Manajemen Pengguna',
                    'roles': 'Manajemen Peran',
                    'notifikasi': 'Notifikasi Broadcast'
                };
                breadcrumbEl.innerText = viewLabels[viewName] || (meta && meta.title) || 'Panel Layanan';
            }
            const sep1 = document.getElementById('admin-breadcrumb-sep-1');
            const catEl = document.getElementById('admin-breadcrumb-category');
            const sep2 = document.getElementById('admin-breadcrumb-sep-2');
            const curEl = document.getElementById('admin-breadcrumb-current');
            if (sep1) sep1.classList.add('hidden');
            if (catEl) catEl.classList.add('hidden');
            if (sep2) sep2.classList.add('hidden');
            if (curEl) curEl.classList.add('hidden');
            

            const hubView = document.getElementById('admin-menu-hub');
            const beritaView = document.getElementById('admin-view-berita');
            const bannerView = document.getElementById('admin-view-banner');
            const santriView = document.getElementById('admin-view-santri');
            const waliView = document.getElementById('admin-view-wali');
            const tahfidzView = document.getElementById('admin-view-tahfidz');
            const tpqView = document.getElementById('admin-view-tpq');
            const soroganView = document.getElementById('admin-view-sorogan');
            const madinView = document.getElementById('admin-view-madin');
            const presensiView = document.getElementById('admin-view-presensi');
            const keuanganView = document.getElementById('admin-view-keuangan');
            const akuntansiView = document.getElementById('admin-view-akuntansi');
            const ppdbView = document.getElementById('admin-view-ppdb');
            const programView = document.getElementById('admin-view-program');
            const galeriView = document.getElementById('admin-view-galeri');
            const pengaturanView = document.getElementById('admin-view-pengaturan');
            const profilLembagaView = document.getElementById('admin-view-profil-lembaga');
            const unitKegiatanView = document.getElementById('admin-view-unit-kegiatan');
            const jadwalKegiatanView = document.getElementById('admin-view-jadwal-kegiatan');
            const alumniView = document.getElementById('admin-view-alumni');
            const notifikasiView = document.getElementById('admin-view-notifikasi');
            const pegawaiView = document.getElementById('admin-view-pegawai');
            const usersView = document.getElementById('admin-view-users');
            const rolesView = document.getElementById('admin-view-roles');

            if (!hubView || !beritaView || !bannerView) return;

            hubView.classList.add('hidden');
            hubView.classList.remove('lg:block', 'block');
            beritaView.classList.add('hidden');
            bannerView.classList.add('hidden');
            if (santriView) santriView.classList.add('hidden');
            if (waliView) waliView.classList.add('hidden');
            if (tahfidzView) tahfidzView.classList.add('hidden');
            if (tpqView) tpqView.classList.add('hidden');
            if (soroganView) soroganView.classList.add('hidden');
            if (madinView) madinView.classList.add('hidden');
            if (presensiView) presensiView.classList.add('hidden');
            if (keuanganView) keuanganView.classList.add('hidden');
            if (akuntansiView) akuntansiView.classList.add('hidden');
            if (ppdbView) ppdbView.classList.add('hidden');
            if (programView) programView.classList.add('hidden');
            if (galeriView) galeriView.classList.add('hidden');
            if (pengaturanView) pengaturanView.classList.add('hidden');
            if (profilLembagaView) profilLembagaView.classList.add('hidden');
            if (unitKegiatanView) unitKegiatanView.classList.add('hidden');
            if (jadwalKegiatanView) jadwalKegiatanView.classList.add('hidden');
            if (alumniView) alumniView.classList.add('hidden');
            if (notifikasiView) notifikasiView.classList.add('hidden');
            if (pegawaiView) pegawaiView.classList.add('hidden');
            if (usersView) usersView.classList.add('hidden');
            if (rolesView) rolesView.classList.add('hidden');

            if (viewName === 'berita') {
                beritaView.classList.remove('hidden');
                renderAdminNewsList();
            } else if (viewName === 'banner') {
                bannerView.classList.remove('hidden');
                renderAdminBannerList();
            } else if (viewName === 'users') {
                if (usersView) usersView.classList.remove('hidden');
                loadAdminUsersData();
            } else if (viewName === 'roles') {
                if (rolesView) rolesView.classList.remove('hidden');
                if (typeof loadAdminRolesData === 'function') {
                    loadAdminRolesData();
                }
            } else if (viewName === 'wali') {
                if (waliView) waliView.classList.remove('hidden');
                if (typeof loadAdminWaliData === 'function') loadAdminWaliData();
            } else if (viewName === 'santri') {
                if (santriView) santriView.classList.remove('hidden');
                if (Array.isArray(adminStudentsData) && adminStudentsData.length > 0) {
                    if (typeof updateAdminStudentStats === 'function') updateAdminStudentStats(adminStudentsData);
                    if (typeof populateAdminStudentProgramFilter === 'function') populateAdminStudentProgramFilter();
                    if (typeof filterAdminStudentsList === 'function') filterAdminStudentsList();
                }
                loadAdminStudentsData();
            } else if (viewName === 'pegawai') {
                if (pegawaiView) pegawaiView.classList.remove('hidden');
                if (typeof loadAdminEmployeesData === 'function') {
                    loadAdminEmployeesData();
                }
            } else if (viewName === 'tahfidz') {
                if (tahfidzView) tahfidzView.classList.remove('hidden');
                if (typeof loadAdminTahfidzData === 'function') {
                    loadAdminTahfidzData();
                }
                if (typeof applyTahfidzRolePermissions === 'function') {
                    applyTahfidzRolePermissions();
                }
            } else if (viewName === 'tpq') {
                if (tpqView) tpqView.classList.remove('hidden');
                if (typeof loadAdminTPQData === 'function') {
                    loadAdminTPQData();
                }
                if (typeof applyTPQRolePermissions === 'function') {
                    applyTPQRolePermissions();
                }
            } else if (viewName === 'sorogan') {
                if (soroganView) soroganView.classList.remove('hidden');
                if (typeof loadAdminSoroganData === 'function') {
                    loadAdminSoroganData();
                }
                if (typeof applySoroganRolePermissions === 'function') {
                    applySoroganRolePermissions();
                }
            } else if (viewName === 'madin') {
                if (madinView) madinView.classList.remove('hidden');
                if (typeof loadAdminMadinData === 'function') {
                    loadAdminMadinData();
                } else if (window.ASNMadin && typeof window.ASNMadin.loadData === 'function') {
                    window.ASNMadin.loadData();
                }
            } else if (viewName === 'presensi') {
                if (presensiView) presensiView.classList.remove('hidden');
                if (typeof loadAdminPresensiData === 'function') {
                    loadAdminPresensiData();
                }
            } else if (viewName === 'keuangan') {
                if (typeof checkKeuanganRoleAccess === 'function') {
                    const chk = checkKeuanganRoleAccess();
                    if (!chk.isAllowed && typeof showToast === 'function') {
                        showToast("⚠️ Akses Terbatas: Fitur Keuangan khusus untuk Super Admin, Admin, dan Bendahara.");
                    }
                }
                if (keuanganView) keuanganView.classList.remove('hidden');
                if (typeof loadAdminKeuanganData === 'function') {
                    loadAdminKeuanganData();
                }
                const activeKTab = subTab || (window.ASNKeuangan && window.ASNKeuangan.activeTab) || 'pos';
                if (typeof switchKeuanganTab === 'function') {
                    switchKeuanganTab(activeKTab);
                }
            } else if (viewName === 'akuntansi') {
                if (typeof checkKeuanganRoleAccess === 'function') {
                    const chk = checkKeuanganRoleAccess();
                    if (!chk.isAllowed && typeof showToast === 'function') {
                        showToast("⚠️ Akses Terbatas: Fitur Akuntansi khusus untuk Super Admin, Admin, dan Bendahara.");
                    }
                }
                if (akuntansiView) akuntansiView.classList.remove('hidden');
                if (typeof loadAdminKeuanganData === 'function') {
                    loadAdminKeuanganData();
                }
                const activeAkTab = subTab || (window.ASNKeuangan && window.ASNKeuangan.activeAkuntansiTab) || 'transaksi';
                if (typeof switchAkuntansiTab === 'function') {
                    switchAkuntansiTab(activeAkTab);
                }
            } else if (viewName === 'notifikasi') {
                if (notifikasiView) notifikasiView.classList.remove('hidden');
                loadAdminNotifikasi();
            } else if (viewName === 'galeri') {
                if (galeriView) galeriView.classList.remove('hidden');
                renderAdminGaleriList();
            } else if (viewName === 'pengaturan') {
                if (pengaturanView) pengaturanView.classList.remove('hidden');
                loadAdminPengaturan();
            } else if (viewName === 'ppdb') {
                if (ppdbView) ppdbView.classList.remove('hidden');
                loadAdminPPDBData();
            } else if (viewName === 'program') {
                if (programView) programView.classList.remove('hidden');
                loadAdminProgramList();
            } else if (viewName === 'profil-lembaga') {
                if (profilLembagaView) profilLembagaView.classList.remove('hidden');
                loadAdminProfilLembaga();
            } else if (viewName === 'unit-kegiatan') {
                if (unitKegiatanView) unitKegiatanView.classList.remove('hidden');
                renderAdminUnitKegiatanList();
            } else if (viewName === 'jadwal-kegiatan') {
                if (jadwalKegiatanView) jadwalKegiatanView.classList.remove('hidden');
                loadAdminJadwalKegiatan();
            } else if (viewName === 'alumni') {
                if (alumniView) alumniView.classList.remove('hidden');
                loadAdminAlumniData();
            } else {
                hubView.classList.remove('hidden');
                if (typeof applyAdminRoleVisibility === 'function') {
                    applyAdminRoleVisibility();
                }
                if (typeof renderAdminAnalyticsChart === 'function') {
                    renderAdminAnalyticsChart(currentAdminAnalyticsRange || '7d');
                }
                if (typeof triggerAdminHubStaggerAnimation === 'function') {
                    triggerAdminHubStaggerAnimation();
                }
                // Idle background pre-fetching agar modul Tahfidz, Sorogan, dan TPQ instan saat dibuka
                scheduleAdminDataPrefetch();
            }

            // Sembunyikan double header di layar mobile saat sub-view aktif
            const mobileNavBar = document.getElementById('admin-mobile-nav-bar');
            if (mobileNavBar) {
                if (!viewName || viewName === 'hub') {
                    mobileNavBar.classList.remove('hidden');
                } else {
                    mobileNavBar.classList.add('hidden');
                }
            }

            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        window.showAdminView = showAdminView;

        let _adminPrefetchScheduled = false;
        function scheduleAdminDataPrefetch() {
            if (_adminPrefetchScheduled) return;
            _adminPrefetchScheduled = true;

            const runPrefetch = () => {
                // Prefetch data santri, pegawai, dan presensi agar 4 KPI selalu merefleksikan data nyata
                if (typeof loadAdminStudentsData === 'function') {
                    loadAdminStudentsData().then(() => {
                        if (typeof updateAdminDashboardKpis === 'function') updateAdminDashboardKpis();
                    }).catch(() => {});
                }
                if (typeof loadAdminEmployeesData === 'function') {
                    loadAdminEmployeesData().then(() => {
                        if (typeof updateAdminDashboardKpis === 'function') updateAdminDashboardKpis();
                    }).catch(() => {});
                }
                if (typeof loadAdminPresensiData === 'function') {
                    loadAdminPresensiData().then(() => {
                        if (typeof updateAdminDashboardKpis === 'function') updateAdminDashboardKpis();
                    }).catch(() => {});
                }

                // Beri jeda kecil agar UI Hub Admin render duluan dengan sangat mulus
                setTimeout(() => {
                    if (typeof loadAdminTahfidzData === 'function') {
                        loadAdminTahfidzData().then(() => {
                            if (typeof updateAdminDashboardKpis === 'function') updateAdminDashboardKpis();
                        }).catch(() => {});
                    }
                }, 800);

                setTimeout(() => {
                    if (typeof loadAdminSoroganData === 'function') {
                        loadAdminSoroganData().catch(() => {});
                    }
                }, 1800);

                setTimeout(() => {
                    if (typeof loadAdminTPQData === 'function') {
                        loadAdminTPQData().catch(() => {});
                    }
                }, 2800);

                setTimeout(() => {
                    if (typeof loadAdminKeuanganData === 'function') {
                        loadAdminKeuanganData().catch(() => {});
                    }
                }, 3800);
            };

            if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
                window.requestIdleCallback(runPrefetch, { timeout: 3500 });
            } else {
                setTimeout(runPrefetch, 600);
            }
        }
        window.scheduleAdminDataPrefetch = scheduleAdminDataPrefetch;

        /**
         * Navigasi Kembali Pintar untuk Sub-View Admin:
         * - Pada layar ponsel (< 1024px), kembali langsung ke Pusat Kontrol Tab Pengaturan
         * - Pada desktop, kembali ke Hub Menu Admin
         */
        function backFromAdminModule() {
            if (window.innerWidth < 1024) {
                if (typeof switchTab === 'function') {
                    switchTab('pengaturan');
                    return;
                }
            }
            showAdminView('hub');
        }
        window.backFromAdminModule = backFromAdminModule;
