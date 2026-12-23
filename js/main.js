        // ==================== MOBILE SPLASH LOGIC ====================
        let isSplashDismissed = false;
        function initMobileSplash() {
            if (isSplashDismissed) return;
            const splashScreen = document.getElementById('mobile-splash-screen');
            const logoContainer = document.getElementById('mobile-splash-logo-container');
            if (!splashScreen) return;

            // Jika desktop (layar >= 768px), langsung sembunyikan splash agar tidak blocking
            if (window.innerWidth >= 768) {
                isSplashDismissed = true;
                splashScreen.style.display = 'none';
                return;
            }

            // Tampilkan animasi logo
            if (logoContainer) {
                setTimeout(() => {
                    logoContainer.classList.remove('scale-110', 'opacity-0');
                    logoContainer.classList.add('scale-100', 'opacity-100');
                }, 50);
            }

            // Hilangkan perlahan dan matikan pointer events (800ms)
            setTimeout(() => {
                splashScreen.classList.add('opacity-0', 'pointer-events-none');
            }, 800);

            // Sembunyikan total dari layout (1500ms)
            setTimeout(() => {
                isSplashDismissed = true;
                splashScreen.style.display = 'none';
            }, 1500);
        }

        // ==================== DROPDOWN & MOBILE NAV CONTROLLERS ====================
        // Desktop dropdown menggunakan pure CSS group-hover & group-focus-within (seperti ASNawiyyah).
        // Fungsi compatibility no-op dipertahankan untuk keamanan panggilan residual.
        function toggleDeskDropdown() {}
        function closeAllDropdowns() {}

        function toggleMobileMenu() {
            const drawer = document.getElementById('mobile-nav-drawer');
            const icon = document.getElementById('mobile-hamburger-icon');
            if (!drawer) return;
            const isOpen = !drawer.classList.contains('hidden');
            if (isOpen) {
                drawer.classList.add('hidden');
                if (icon) icon.className = 'fa-solid fa-bars';
            } else {
                drawer.classList.remove('hidden');
                if (icon) icon.className = 'fa-solid fa-xmark';
            }
        }

        function closeMobileDrawer() {
            const drawer = document.getElementById('mobile-nav-drawer');
            const icon = document.getElementById('mobile-hamburger-icon');
            if (drawer) drawer.classList.add('hidden');
            if (icon) icon.className = 'fa-solid fa-bars';
        }

        function closeMobileMenu() {
            closeMobileDrawer();
        }

        function toggleMobileSubmenu(id) {
            const target = document.getElementById(id);
            if (!target) return;
            const isHidden = target.classList.contains('hidden');
            const arrow = document.getElementById(id.replace('mob-sub-', 'mob-arrow-'));
            if (isHidden) {
                target.classList.remove('hidden');
                if (arrow) arrow.style.transform = 'rotate(180deg)';
            } else {
                target.classList.add('hidden');
                if (arrow) arrow.style.transform = 'rotate(0deg)';
            }
        }

        // Handler backdrop & Escape untuk Mobile Drawer
        (function initMobileDrawerInteractions() {
            const drawer = document.getElementById('mobile-nav-drawer');
            if (drawer) {
                drawer.addEventListener('click', function (e) {
                    if (e.target === drawer) {
                        closeMobileDrawer();
                    }
                });
            }
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') {
                    closeMobileDrawer();
                }
            });
        })();

        // Trigger sedini mungkin agar mobile tidak menunggu asset berat
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                initMobileSplash();
            });
        } else {
            initMobileSplash();
        }

        // ==================== INISIALISASI UTAMA (SINGLE ONLOAD) ====================
        window.onload = function () {
            initThemeUI();
            initMobileSplash();
            initializeProgramRuntime();
            // Eksekusi paralel tanpa blocking waterfall
            loadBanners();
            loadNews();
            if (typeof loadGaleri === 'function') {
                loadGaleri();
            }
            if (typeof loadPengaturan === 'function') {
                loadPengaturan();
            }
            if (typeof loadUnitKegiatan === 'function') {
                loadUnitKegiatan();
            }
            loadNotifikasi();
            if (typeof renderCalendar === 'function') {
                try {
                    renderCalendar();
                } catch (calErr) {
                    console.warn("Calendar render skipped/error:", calErr);
                }
            }
            // Client-side routing dieksekusi secara independen agar deep link selalu aktif
            handleClientRouting();

            // Non-blocking ASNIdentity session hydration (tidak menghambat render aplikasi publik)
            if (typeof ASNIdentity !== 'undefined' && typeof ASNIdentity.hydrateSession === 'function') {
                ASNIdentity.hydrateSession().catch(err => {
                    console.warn("ASNIdentity background hydration error:", err);
                });
            }
        };

        // Render program, banner, berita, kalender & notifikasi secepat kilat sebelum window.onload (Stale-While-Revalidate)
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                if (typeof initializeProgramRuntime === 'function') initializeProgramRuntime();
                loadBanners();
                loadNews();
                loadNotifikasi();
                if (typeof renderCalendar === 'function') {
                    try { renderCalendar(); } catch (e) {}
                }
                handleClientRouting();
            });
        } else {
            if (typeof initializeProgramRuntime === 'function') initializeProgramRuntime();
            loadBanners();
            loadNews();
            loadNotifikasi();
            if (typeof renderCalendar === 'function') {
                try { renderCalendar(); } catch (e) {}
            }
            handleClientRouting();
        }

        function navigateToNews() {
            const target = '/berita/';

            if (window.location.pathname !== target) {
                history.pushState({}, '', target);
            }

            switchTab('kabar');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        function handleClientRouting() {
            // Cek URL fallback dari 404.html (GitHub Pages)
            const params = new URLSearchParams(window.location.search);
            const route = params.get('route');
            if (route) {
                window.history.replaceState({}, '', route);
            }

            const path = window.location.pathname.replace(/\/+$/, '') || '/';

            if (path === '/berita') {
                switchTab('kabar', false);
            } else if (path === '/tentang-kami') {
                switchTab('profil', false);
            } else if (path === '/sejarah-berdirinya') {
                switchTab('sejarah-berdirinya', false);
            } else if (path === '/tujuan-visi-misi') {
                switchTab('tujuan-visi-misi', false);
            } else if (path === '/struktur-kepengurusan') {
                switchTab('struktur-kepengurusan', false);
            } else if (path === '/pendidikan/semua-program-pilihan') {
                switchTab('program-pilihan', false);
            } else if (path === '/pendidikan/ma-tahfidz' || path === '/pendidikan/sd-islam-unggulan') {
                switchTab('ma-tahfidz', false);
            } else if (path === '/pendidikan/pesantren-tahfidz-anak') {
                switchTab('tahfidz-anak', false);
            } else if (path === '/pendidikan/pesantren-reguler-putra-putri' || path === '/pendidikan/pesantren-dewasa-putra') {
                switchTab('reguler-putra-putri', false);
            } else if (path === '/pendidikan/pesantren-tahfidz-dewasa' || path === '/pendidikan/pesantren-dewasa-putri') {
                switchTab('tahfidz-dewasa', false);
            } else if (path === '/kehidupan-santri/jadwal-kegiatan') {
                switchTab('jadwal-kegiatan', false);
            } else if (path === '/kehidupan-santri/unit-kegiatan') {
                switchTab('unit-kegiatan', false);
            } else if (path === '/kehidupan-santri/poskestren') {
                switchTab('poskestren', false);
            } else if (path === '/app' || path.startsWith('/app/') || path.endsWith('app.html')) {
                document.body.classList.remove('is-admin-view');
                const hasAppShell = Boolean(
                    document.getElementById('page-admin') ||
                    document.querySelector('link[rel="canonical"][href$="/app"]') ||
                    document.body.classList.contains('is-app-mode')
                );
                if (hasAppShell) {
                    if (path === '/app/ibadah' || path.startsWith('/app/ibadah/')) {
                        if (path === '/app/ibadah/quran') switchTab('quran-index', false);
                        else if (path === '/app/ibadah/quran/baca') switchTab('quran-detail', false);
                        else if (path === '/app/ibadah/quran/halaman') switchTab('quran-page', false);
                        else if (path === '/app/ibadah/maulid') switchTab('maulid-hub', false);
                        else if (path === '/app/ibadah/maulid/ad-dibai') switchTab('maulid-index', false);
                        else if (path === '/app/ibadah/maulid/ad-dibai/baca') switchTab('maulid-detail', false);
                        else if (path === '/app/ibadah/burdah') switchTab('burdah-index', false);
                        else if (path === '/app/ibadah/tahlil-dan-yasin') switchTab('tahlil-yasin', false);
                        else if (path === '/app/ibadah/jadwal-sholat') {
                            if (typeof openJadwalSholatPage === 'function') openJadwalSholatPage();
                            else switchTab('jadwal-sholat', false);
                        } else if (path === '/app/ibadah/kiblat' || path === '/app/ibadah/arah-kiblat') {
                            if (typeof openKompasKiblatPage === 'function') openKompasKiblatPage();
                            else switchTab('kompas-kiblat', false);
                        } else if (path === '/app/ibadah/wirid' || path === '/app/ibadah/wirid-hub') {
                            if (typeof openWiridPage === 'function') openWiridPage(false);
                            else switchTab('wirid-hub', false);
                        } else if (path === '/app/ibadah/wirid/manaqib' || path === '/app/ibadah/manaqib') {
                            if (typeof openManaqibPage === 'function') openManaqibPage(false);
                            else switchTab('manaqib', false);
                        } else if (path === '/app/ibadah/doa' || path === '/app/ibadah/doa-hub') {
                            if (typeof openDoaPage === 'function') openDoaPage(false);
                            else switchTab('doa-hub', false);
                        } else if (path === '/app/ibadah/tutorial' || path === '/app/ibadah/tutorial-ibadah') {
                            if (typeof openTutorialIbadahPage === 'function') openTutorialIbadahPage(false);
                            else switchTab('tutorial-ibadah-hub', false);
                        } else switchTab('ibadah', false);
                    } else if (path === '/app/berita' || path.startsWith('/app/berita/') || path === '/app/kabar') {
                        const slug = path.split('/app/berita/')[1];
                        if (slug) {
                            bacaBerita(slug, true);
                        } else {
                            switchTab('kabar', false);
                        }
                    } else if (path === '/app/kalender') {
                        switchTab('kalender', false);
                    } else if (path === '/app/pengaturan') {
                        switchTab('pengaturan', false);
                    } else if (path === '/app/notifikasi') {
                        switchTab('notifikasi', false);
                    } else if (path === '/app/profil') {
                        switchTab('profil', false);
                    } else if (path === '/app/program') {
                        switchTab('program-pilihan', false);
                    } else if (path === '/app/jadwal') {
                        switchTab('jadwal-kegiatan', false);
                    } else if (path === '/app/unit') {
                        switchTab('unit-kegiatan', false);
                    } else if (path === '/app/ma-tahfidz') {
                        switchTab('ma-tahfidz', false);
                    } else if (path === '/app/alumni') {
                        switchTab('alumni', false);
                    } else if (path === '/app/galeri') {
                        switchTab('galeri', false);
                    } else {
                        switchTab('beranda', false);
                    }
                } else {
                    const targetHref = window.location.protocol === 'file:' ? 'app.html' : path;
                    if (window.location.protocol === 'file:' || window.location.pathname.replace(/\/+$/, '') !== path) {
                        window.location.href = targetHref;
                    } else {
                        switchTab('beranda', false);
                    }
                }
            } else if (path === '/administrator' || path === '/admin') {
                document.body.classList.add('is-admin-view');
                if (!document.getElementById('page-admin')) {
                    window.location.href = window.location.protocol === 'file:' ? 'app.html' : '/admin';
                    return;
                }
                switchTab('admin', false);
            } else if (path === '/pengaturan') {
                const isMobile = window.innerWidth < 1024;
                const isAdmin = (typeof checkIsAdminLoggedIn === 'function')
                    ? checkIsAdminLoggedIn()
                    : ((typeof isAdminLoggedIn !== 'undefined' && isAdminLoggedIn) || (typeof ASNIdentity !== 'undefined' && (ASNIdentity.currentRole === 'admin' || ASNIdentity.currentRole === 'editor')));
                if (isMobile) {
                    window.history.replaceState({ tab: 'pengaturan' }, '', '/');
                    switchTab('pengaturan', false);
                } else if (isAdmin) {
                    window.history.replaceState({ tab: 'admin' }, '', '/administrator');
                    switchTab('admin', false);
                } else {
                    switchTab('pengaturan', false);
                }
            } else if (path === '/notifikasi') {
                  switchTab('notifikasi', false);
                  const notifIdParam = params.get('id');
                  if (notifIdParam) {
                      setTimeout(() => openNotifikasiDetail(notifIdParam), 400);
                  }
            } else if (path === '/kehidupan-santri/ikatan-alumni') {
                  switchTab('alumni', false);
              } else if (path === '/kehidupan-santri/ikatan-alumni/form-data-alumni') {
                  switchTab('form-alumni', false);
            } else if (path === '/layanan') {
                switchTab('layanan-hub', false);
            } else if (path === '/layanan/galeri') {
                switchTab('galeri', false);
            } else if (path === '/layanan/kalender') {
                switchTab('kalender', false);
            } else if (path === '/layanan/portal-ibadah') {
                switchTab('ibadah', false);
            } else if (path === '/layanan/portal-ibadah/maulid') {
                switchTab('maulid-hub', false);
            } else if (path === '/layanan/portal-ibadah/maulid/ad-dibai') {
                switchTab('maulid-index', false);
            } else if (path === '/layanan/portal-ibadah/maulid/ad-dibai/baca') {
                switchTab('maulid-detail', false);
            } else if (path === '/layanan/portal-ibadah/burdah') {
                if (typeof openBurdahIndex === 'function') openBurdahIndex();
                else switchTab('burdah-index', false);
            } else if (path === '/layanan/portal-ibadah/tahlil-dan-yasin') {
                if (typeof openTahlilYasinPage === 'function') openTahlilYasinPage();
                else switchTab('tahlil-yasin', false);
            } else if (path === '/layanan/portal-ibadah/quran/pojok') {
                if (typeof openQuranPojokIndexTab === 'function') openQuranPojokIndexTab();
                else switchTab('quran-index', false);
            } else if (path === '/layanan/portal-ibadah/quran/halaman') {
                switchTab('quran-page', false);
            } else if (path.startsWith('/berita/')) {
                const slug = path.split('/berita/')[1];
                if (slug) {
                    bacaBerita(slug, true);
                }
            }

            const legacyId = params.get('id');
            if (legacyId) {
                bacaBerita(legacyId);
            }
        }
        window.addEventListener('popstate', (e) => {
            const path = window.location.pathname.replace(/\/+$/, '') || '/';
            if (path.startsWith('/berita/')) {
                const slug = path.split('/berita/')[1];
                if (slug) bacaBerita(slug, true);
            } else if (path === '/berita') {
                switchTab('kabar', false);
            } else if (path === '/tentang-kami') {
                switchTab('profil', false);
            } else if (path === '/sejarah-berdirinya') {
                switchTab('sejarah-berdirinya', false);
            } else if (path === '/tujuan-visi-misi') {
                switchTab('tujuan-visi-misi', false);
            } else if (path === '/struktur-kepengurusan') {
                switchTab('struktur-kepengurusan', false);
            } else if (path === '/pendidikan/semua-program-pilihan') {
                switchTab('program-pilihan', false);
            } else if (path === '/pendidikan/ma-tahfidz' || path === '/pendidikan/sd-islam-unggulan') {
                switchTab('ma-tahfidz', false);
            } else if (path === '/pendidikan/pesantren-tahfidz-anak') {
                switchTab('tahfidz-anak', false);
            } else if (path === '/pendidikan/pesantren-reguler-putra-putri' || path === '/pendidikan/pesantren-dewasa-putra') {
                switchTab('reguler-putra-putri', false);
            } else if (path === '/pendidikan/pesantren-tahfidz-dewasa' || path === '/pendidikan/pesantren-dewasa-putri') {
                switchTab('tahfidz-dewasa', false);
            } else if (path === '/kehidupan-santri/jadwal-kegiatan') {
                switchTab('jadwal-kegiatan', false);
            } else if (path === '/kehidupan-santri/unit-kegiatan') {
                switchTab('unit-kegiatan', false);
            } else if (path === '/kehidupan-santri/poskestren') {
                switchTab('poskestren', false);
            } else if (path === '/kehidupan-santri/ikatan-alumni') {
                  switchTab('alumni', false);
              } else if (path === '/kehidupan-santri/ikatan-alumni/form-data-alumni') {
                  switchTab('form-alumni', false);
            } else if (path === '/layanan') {
                switchTab('layanan-hub', false);
            } else if (path === '/layanan/galeri') {
                switchTab('galeri', false);
            } else if (path === '/layanan/kalender') {
                switchTab('kalender', false);
            } else if (path === '/layanan/portal-ibadah') {
                switchTab('ibadah', false);
            } else if (path === '/layanan/portal-ibadah/maulid') {
                switchTab('maulid-hub', false);
            } else if (path === '/layanan/portal-ibadah/maulid/ad-dibai') {
                switchTab('maulid-index', false);
            } else if (path === '/layanan/portal-ibadah/burdah') {
                if (typeof openBurdahIndex === 'function') openBurdahIndex();
                else switchTab('burdah-index', false);
            } else if (path === '/layanan/portal-ibadah/tahlil-dan-yasin') {
                if (typeof openTahlilYasinPage === 'function') openTahlilYasinPage();
                else switchTab('tahlil-yasin', false);
            } else if (path === '/layanan/portal-ibadah/quran/pojok') {
                if (typeof openQuranPojokIndexTab === 'function') openQuranPojokIndexTab();
                else switchTab('quran-index', false);
            } else if (path === '/layanan/portal-ibadah/quran/halaman') {
                switchTab('quran-page', false);
            } else if (path === '/app' || path.startsWith('/app/') || path.endsWith('app.html')) {
                const hasAppShell = Boolean(
                    document.getElementById('page-admin') ||
                    document.querySelector('link[rel="canonical"][href$="/app"]') ||
                    document.body.classList.contains('is-app-mode')
                );
                if (hasAppShell) {
                    if (path === '/app/ibadah' || path.startsWith('/app/ibadah/')) {
                        if (path === '/app/ibadah/quran') switchTab('quran-index', false);
                        else if (path === '/app/ibadah/quran/baca') switchTab('quran-detail', false);
                        else if (path === '/app/ibadah/quran/halaman') switchTab('quran-page', false);
                        else if (path === '/app/ibadah/maulid') switchTab('maulid-hub', false);
                        else if (path === '/app/ibadah/maulid/ad-dibai') switchTab('maulid-index', false);
                        else if (path === '/app/ibadah/maulid/ad-dibai/baca') switchTab('maulid-detail', false);
                        else if (path === '/app/ibadah/burdah') switchTab('burdah-index', false);
                        else if (path === '/app/ibadah/tahlil-dan-yasin') switchTab('tahlil-yasin', false);
                        else if (path === '/app/ibadah/jadwal-sholat') {
                            if (typeof openJadwalSholatPage === 'function') openJadwalSholatPage();
                            else switchTab('jadwal-sholat', false);
                        } else if (path === '/app/ibadah/kiblat' || path === '/app/ibadah/arah-kiblat') {
                            if (typeof openKompasKiblatPage === 'function') openKompasKiblatPage();
                            else switchTab('kompas-kiblat', false);
                        } else if (path === '/app/ibadah/wirid' || path === '/app/ibadah/wirid-hub') {
                            if (typeof openWiridPage === 'function') openWiridPage(false);
                            else switchTab('wirid-hub', false);
                        } else if (path === '/app/ibadah/wirid/manaqib' || path === '/app/ibadah/manaqib') {
                            if (typeof openManaqibPage === 'function') openManaqibPage(false);
                            else switchTab('manaqib', false);
                        } else if (path === '/app/ibadah/doa' || path === '/app/ibadah/doa-hub') {
                            if (typeof openDoaPage === 'function') openDoaPage(false);
                            else switchTab('doa-hub', false);
                        } else if (path === '/app/ibadah/tutorial' || path === '/app/ibadah/tutorial-ibadah') {
                            if (typeof openTutorialIbadahPage === 'function') openTutorialIbadahPage(false);
                            else switchTab('tutorial-ibadah-hub', false);
                        } else switchTab('ibadah', false);
                    } else if (path === '/app/berita' || path.startsWith('/app/berita/') || path === '/app/kabar') {
                        const slug = path.split('/app/berita/')[1];
                        if (slug) {
                            bacaBerita(slug, true);
                        } else {
                            switchTab('kabar', false);
                        }
                    } else if (path === '/app/kalender') {
                        switchTab('kalender', false);
                    } else if (path === '/app/pengaturan') {
                        switchTab('pengaturan', false);
                    } else if (path === '/app/notifikasi') {
                        switchTab('notifikasi', false);
                    } else if (path === '/app/profil') {
                        switchTab('profil', false);
                    } else if (path === '/app/program') {
                        switchTab('program-pilihan', false);
                    } else if (path === '/app/jadwal') {
                        switchTab('jadwal-kegiatan', false);
                    } else if (path === '/app/unit') {
                        switchTab('unit-kegiatan', false);
                    } else if (path === '/app/ma-tahfidz') {
                        switchTab('ma-tahfidz', false);
                    } else if (path === '/app/alumni') {
                        switchTab('alumni', false);
                    } else if (path === '/app/galeri') {
                        switchTab('galeri', false);
                    } else {
                        switchTab('beranda', false);
                    }
                } else {
                    const targetHref = window.location.protocol === 'file:' ? 'app.html' : path;
                    if (window.location.protocol === 'file:' || window.location.pathname.replace(/\/+$/, '') !== path) {
                        window.location.href = targetHref;
                    } else {
                        switchTab('beranda', false);
                    }
                }
            } else if (path === '/administrator' || path === '/admin') {
                if (!document.getElementById('page-admin')) {
                    window.location.href = window.location.protocol === 'file:' ? 'app.html' : '/admin';
                    return;
                }
                const isMobile = window.innerWidth < 768;
                if (isMobile) {
                    window.history.replaceState({ tab: 'pengaturan' }, '', '/');
                    switchTab('pengaturan', false);
                } else {
                    switchTab('admin', false);
                }
            } else if (path === '/pengaturan') {
                const isMobile = window.innerWidth < 768;
                const isAdmin = (typeof checkIsAdminLoggedIn === 'function')
                    ? checkIsAdminLoggedIn()
                    : ((typeof isAdminLoggedIn !== 'undefined' && isAdminLoggedIn) || (typeof ASNIdentity !== 'undefined' && (ASNIdentity.currentRole === 'admin' || ASNIdentity.currentRole === 'editor')));
                if (isMobile) {
                    window.history.replaceState({ tab: 'pengaturan' }, '', '/');
                    switchTab('pengaturan', false);
                } else if (isAdmin) {
                    window.history.replaceState({ tab: 'admin' }, '', '/administrator');
                    switchTab('admin', false);
                } else {
                    switchTab('pengaturan', false);
                }
            } else {
                switchTab('beranda', false);
            }
        });

        // ==================== SISTEM TABS (NAVIGASI SPA) ====================
        function scrollToSection(id) {
            setTimeout(() => {
                const el = document.getElementById(id);
                if (el) {
                    const y = el.getBoundingClientRect().top + window.pageYOffset - 100;
                    window.scrollTo({ top: y, behavior: 'smooth' });
                }
            }, 300);
        }

        const _loadedScripts = new Set();
        function loadScriptOnDemand(src) {
            if (_loadedScripts.has(src) || document.querySelector('script[src="' + src + '"]')) {
                _loadedScripts.add(src);
                return;
            }
            _loadedScripts.add(src);
            var s = document.createElement('script');
            s.src = src;
            s.defer = true;
            document.body.appendChild(s);
        }

        let _ibadahDataLoaded = false;
        function ensureIbadahDataLoaded() {
            if (_ibadahDataLoaded) return;
            _ibadahDataLoaded = true;
            loadScriptOnDemand('js/ibadah.js');
            loadScriptOnDemand('js/jadwal-sholat.js');
            ['data-maulid-dibai.js', 'data-qasidah-burdah.js', 'data-tahlil-yasin.js'].forEach(loadScriptOnDemand);
        }

        function switchTab(tabId, updateUrl = true, customUrl = null) {
            if (tabId === 'ibadah' || tabId === 'maulid-hub' || tabId.includes('maulid') || tabId.includes('burdah') || tabId.includes('tahlil') || tabId.includes('quran')) {
                ensureIbadahDataLoaded();
            } else if (tabId === 'kiblat') {
                loadScriptOnDemand('js/kiblat.js');
            } else if (tabId === 'manaqib') {
                loadScriptOnDemand('js/manaqib.js');
            } else if (tabId === 'alumni') {
                loadScriptOnDemand('js/alumni.js');
            } else if (tabId === 'ppdb') {
                loadScriptOnDemand('js/ppdb.js');
            } else if (tabId === 'panduan') {
                loadScriptOnDemand('js/panduan.js?v=1');
            } else if (tabId === 'pengaturan' || tabId === 'login' || tabId === 'admin' || tabId === 'akun') {
                loadScriptOnDemand('js/roles.js?v=30');
                loadScriptOnDemand('js/auth.js?v=30');
                loadScriptOnDemand('https://accounts.google.com/gsi/client');
            }
            // Guard Decoupling: Jika tab admin diminta dari portal publik tanpa elemen page-admin, arahkan ke aplikasi internal /admin
            if (tabId === 'admin' && !document.getElementById('page-admin')) {
                window.location.href = window.location.protocol === 'file:' ? 'app.html' : '/admin';
                return;
            }

            const isUserAdmin = (typeof checkIsAdminLoggedIn === 'function')
                ? checkIsAdminLoggedIn()
                : ((typeof isAdminLoggedIn !== 'undefined' && isAdminLoggedIn) || (typeof ASNIdentity !== 'undefined' && (ASNIdentity.currentRole === 'admin' || ASNIdentity.currentRole === 'editor')));

            if (tabId === 'admin' && window.innerWidth < 1024 && !isUserAdmin) {
                if (updateUrl) {
                    window.history.replaceState({ tab: 'pengaturan' }, '', '/');
                }
                switchTab('pengaturan', updateUrl);
                return;
            }

            const isAppContext = window.location.pathname.startsWith('/app') || 
                                 window.location.pathname.endsWith('app.html') ||
                                 (typeof isStandalone === 'function' && isStandalone()) ||
                                 document.body.classList.contains('is-app-mode') ||
                                 document.body.classList.contains('is-pwa-standalone') ||
                                 ((document.getElementById('page-admin') || document.querySelector('link[rel="canonical"][href$="/app"]')) && !document.getElementById('hero-carousel'));

            // Jangan pernah alihkan ke tab admin jika sedang di rute /app atau mode PWA!
            if (tabId === 'pengaturan' && window.innerWidth >= 1024 && !isAppContext) {
                if (isUserAdmin) {
                    switchTab('admin', updateUrl);
                    return;
                }
            }

            // Pada web portal mobile biasa non-app, jangan ubah URL saat membuka pengaturan
            if (!isAppContext && tabId === 'pengaturan' && window.innerWidth < 1024) {
                updateUrl = false;
            }

            if (updateUrl) {
                let targetUrl = isAppContext ? '/app' : '/';
                if (customUrl) {
                    targetUrl = customUrl;
                } else if (isAppContext) {
                    // ==========================================
                    // 1. RUTE SUB-SLUG KONSISTEN APLIKASI MOBILE (/app/...)
                    // ==========================================
                    if (tabId === 'beranda') targetUrl = '/app';
                    else if (tabId === 'ibadah') targetUrl = '/app/ibadah';
                    else if (tabId === 'jadwal-sholat') targetUrl = '/app/ibadah/jadwal-sholat';
                    else if (tabId === 'quran-index') targetUrl = '/app/ibadah/quran';
                    else if (tabId === 'quran-detail') targetUrl = '/app/ibadah/quran/baca';
                    else if (tabId === 'quran-page') targetUrl = '/app/ibadah/quran/halaman';
                    else if (tabId === 'maulid-hub') targetUrl = '/app/ibadah/maulid';
                    else if (tabId === 'maulid-index') targetUrl = '/app/ibadah/maulid/ad-dibai';
                    else if (tabId === 'maulid-detail') targetUrl = '/app/ibadah/maulid/ad-dibai/baca';
                    else if (tabId === 'burdah-index') targetUrl = '/app/ibadah/burdah';
                    else if (tabId === 'tahlil-yasin') targetUrl = '/app/ibadah/tahlil-dan-yasin';
                    else if (tabId === 'kompas-kiblat') targetUrl = '/app/ibadah/kiblat';
                    else if (tabId === 'wirid-hub') targetUrl = '/app/ibadah/wirid';
                    else if (tabId === 'manaqib') targetUrl = '/app/ibadah/wirid/manaqib';
                    else if (tabId === 'doa-hub') targetUrl = '/app/ibadah/doa';
                    else if (tabId === 'tutorial-ibadah-hub') targetUrl = '/app/ibadah/tutorial';
                    else if (tabId === 'kabar') targetUrl = '/app/berita';
                    else if (tabId === 'kalender') targetUrl = '/app/kalender';
                    else if (tabId === 'pengaturan') targetUrl = '/app/pengaturan';
                    else if (tabId === 'notifikasi') targetUrl = '/app/notifikasi';
                    else if (tabId === 'profil') targetUrl = '/app/profil';
                    else if (tabId === 'program-pilihan') targetUrl = '/app/program';
                    else if (tabId === 'jadwal-kegiatan') targetUrl = '/app/jadwal';
                    else if (tabId === 'unit-kegiatan') targetUrl = '/app/unit';
                    else if (tabId === 'ma-tahfidz' || tabId === 'sd-islam') targetUrl = '/app/ma-tahfidz';
                    else if (tabId === 'alumni' || tabId === 'form-alumni') targetUrl = '/app/alumni';
                    else if (tabId === 'galeri') targetUrl = '/app/galeri';
                    else if (tabId === 'admin') targetUrl = '/admin';
                    else targetUrl = '/app';
                } else {
                    // ==========================================
                    // 2. RUTE WEB PORTAL PUBLIK (SEO-FRIENDLY)
                    // ==========================================
                    if (tabId === 'profil') targetUrl = '/tentang-kami/';
                    else if (tabId === 'sejarah-berdirinya') targetUrl = '/sejarah-berdirinya';
                    else if (tabId === 'tujuan-visi-misi') targetUrl = '/tujuan-visi-misi';
                    else if (tabId === 'struktur-kepengurusan') targetUrl = '/struktur-kepengurusan';
                    else if (tabId === 'kabar') targetUrl = '/berita/';
                    else if (tabId === 'program-pilihan') targetUrl = '/pendidikan/semua-program-pilihan/';
                    else if (tabId === 'ma-tahfidz' || tabId === 'sd-islam') targetUrl = '/pendidikan/ma-tahfidz/';
                    else if (tabId === 'tahfidz-anak') targetUrl = '/pendidikan/pesantren-tahfidz-anak/';
                    else if (tabId === 'reguler-putra-putri' || tabId === 'dewasa-putra') targetUrl = '/pendidikan/pesantren-reguler-putra-putri/';
                    else if (tabId === 'tahfidz-dewasa' || tabId === 'dewasa-putri') targetUrl = '/pendidikan/pesantren-tahfidz-dewasa/';
                    else if (tabId === 'jadwal-kegiatan') targetUrl = '/kehidupan-santri/jadwal-kegiatan/';
                    else if (tabId === 'unit-kegiatan') targetUrl = '/kehidupan-santri/unit-kegiatan/';
                    else if (tabId === 'poskestren') targetUrl = '/kehidupan-santri/poskestren/';
                    else if (tabId === 'admin') targetUrl = '/admin';
                    else if (tabId === 'pengaturan') targetUrl = '/pengaturan';
                    else if (tabId === 'notifikasi') targetUrl = '/notifikasi';
                    else if (tabId === 'alumni') targetUrl = '/kehidupan-santri/ikatan-alumni/';
                    else if (tabId === 'form-alumni') targetUrl = '/kehidupan-santri/ikatan-alumni/form-data-alumni/';
                    else if (tabId === 'layanan-hub') targetUrl = '/layanan/';
                    else if (tabId === 'galeri') targetUrl = '/layanan/galeri/';
                    else if (tabId === 'kalender') targetUrl = '/layanan/kalender/';
                    else if (tabId === 'ibadah') targetUrl = '/layanan/portal-ibadah/';
                    else if (tabId === 'quran-index') targetUrl = '/layanan/portal-ibadah/quran/';
                    else if (tabId === 'quran-detail') targetUrl = '/layanan/portal-ibadah/quran/baca/';
                    else if (tabId === 'maulid-hub') targetUrl = '/layanan/portal-ibadah/maulid/';
                    else if (tabId === 'maulid-index') targetUrl = '/layanan/portal-ibadah/maulid/ad-dibai/';
                    else if (tabId === 'maulid-detail') targetUrl = '/layanan/portal-ibadah/maulid/ad-dibai/baca/';
                    else if (tabId === 'burdah-index') targetUrl = '/layanan/portal-ibadah/burdah/';
                    else if (tabId === 'tahlil-yasin') targetUrl = '/layanan/portal-ibadah/tahlil-dan-yasin/';
                    else if (tabId === 'kompas-kiblat') targetUrl = '/layanan/portal-ibadah/kiblat/';
                    else if (tabId === 'wirid-hub') targetUrl = '/layanan/portal-ibadah/wirid/';
                    else if (tabId === 'manaqib') targetUrl = '/layanan/portal-ibadah/wirid/manaqib/';
                    else if (tabId === 'doa-hub') targetUrl = '/layanan/portal-ibadah/doa/';
                    else if (tabId === 'tutorial-ibadah-hub') targetUrl = '/layanan/portal-ibadah/tutorial/';
                    else if (tabId === 'quran-page') targetUrl = '/layanan/portal-ibadah/quran/halaman/';
                    else if (tabId === 'beranda') targetUrl = '/';
                }

                if (window.location.pathname !== targetUrl && (
                    tabId === 'profil' || tabId === 'sejarah-berdirinya' || tabId === 'tujuan-visi-misi' || tabId === 'struktur-kepengurusan' ||
                    tabId === 'kabar' || tabId === 'program-pilihan' ||
                    tabId === 'ma-tahfidz' || tabId === 'sd-islam' || tabId === 'tahfidz-anak' || 
                    tabId === 'reguler-putra-putri' || tabId === 'dewasa-putra' || 
                    tabId === 'tahfidz-dewasa' || tabId === 'dewasa-putri' ||
                    tabId === 'jadwal-kegiatan' || tabId === 'unit-kegiatan' || tabId === 'poskestren' || tabId === 'admin' || tabId === 'pengaturan' || tabId === 'notifikasi' || tabId === 'alumni' || tabId === 'form-alumni' ||
                    tabId === 'layanan-hub' || tabId === 'galeri' || tabId === 'kalender' || tabId === 'ibadah' ||
                    tabId === 'quran-index' || tabId === 'quran-detail' || tabId === 'quran-page' ||
                    tabId === 'maulid-hub' || tabId === 'maulid-index' || tabId === 'maulid-detail' ||
                    tabId === 'burdah-index' || tabId === 'tahlil-yasin' ||
                    tabId === 'kompas-kiblat' || tabId === 'wirid-hub' || tabId === 'manaqib' || tabId === 'doa-hub' || tabId === 'tutorial-ibadah-hub' ||
                    tabId === 'beranda')) {
                    history.pushState({ tab: tabId }, '', targetUrl);
                }
            }

            if (tabId === 'profil' || tabId === 'sejarah-berdirinya' || tabId === 'tujuan-visi-misi' || tabId === 'struktur-kepengurusan') {
                if (typeof loadPublicProfilLembaga === 'function') {
                    loadPublicProfilLembaga();
                }
            }

            if (tabId === 'pengaturan') {
                if (typeof ASNJadwalSholat !== 'undefined') {
                    ASNJadwalSholat.initPrayerSettings();
                }
            }

            document.querySelectorAll('.tab-content').forEach(el => {
                el.classList.add('hidden');
                el.classList.remove('block');
            });

            const targetTab = document.getElementById(`page-${tabId}`);
            if (targetTab) {
                targetTab.classList.remove('hidden');
                if (!targetTab.classList.contains('flex')) {
                    targetTab.classList.add('block');
                }
                // Gulir halaman langsung ke atas agar tab langsung terlihat oleh pengguna
                window.scrollTo({ top: 0, behavior: 'instant' });
            }

            // Hide menus for Admin layout
            // Sembunyikan header publik dan menu navigasi khusus saat membuka Dashboard Admin (Edge-to-Edge 100vh)
            const mainDesktopHeader = document.getElementById('main-desktop-header');
            const mainMobileHeader = document.getElementById('main-mobile-header');
            const deskNavMenu = document.getElementById('desk-nav-menu');
            const deskActionMenu = document.getElementById('desk-action-menu');
            const mobileBottomNav = document.getElementById('mobile-bottom-nav');
            const mainFooter = document.querySelector('footer');

            if (tabId === 'admin') {
                document.body.classList.add('is-admin-view');
                if (mainDesktopHeader) mainDesktopHeader.style.display = 'none';
                if (mainMobileHeader) mainMobileHeader.style.display = 'none';
                if (deskNavMenu) deskNavMenu.style.display = 'none';
                if (deskActionMenu) deskActionMenu.style.display = 'none';
                if (mobileBottomNav) mobileBottomNav.style.display = 'none';
                if (mainFooter) mainFooter.style.display = 'none';

                // Pastikan Live Clock & Telemetri Admin langsung menyala
                if (typeof initAdminTopbarClock === 'function') {
                    initAdminTopbarClock();
                }

                const isUserAdmin = (typeof checkIsAdminLoggedIn === 'function')
                    ? checkIsAdminLoggedIn()
                    : ((typeof isAdminLoggedIn !== 'undefined' && isAdminLoggedIn) || (typeof ASNIdentity !== 'undefined' && (ASNIdentity.currentRole === 'admin' || ASNIdentity.currentRole === 'editor')));

                if (!isUserAdmin) {
                    setTimeout(() => {
                        const stillAdmin = (typeof checkIsAdminLoggedIn === 'function')
                            ? checkIsAdminLoggedIn()
                            : ((typeof isAdminLoggedIn !== 'undefined' && isAdminLoggedIn) || (typeof ASNIdentity !== 'undefined' && (ASNIdentity.currentRole === 'admin' || ASNIdentity.currentRole === 'editor')));
                        if (!stillAdmin) {
                            if (typeof openAdminAuthModal === 'function') {
                                openAdminAuthModal();
                            } else if (typeof openAdminLoginModal === 'function') {
                                openAdminLoginModal();
                            }
                        }
                    }, 100);
                } else {
                    if (typeof isAdminLoggedIn !== 'undefined') isAdminLoggedIn = true;
                    if (typeof scheduleAdminDataPrefetch === 'function') {
                        scheduleAdminDataPrefetch();
                    }
                    if (typeof updateAdminDashboardKpis === 'function') {
                        updateAdminDashboardKpis();
                    }
                }
            } else {
                document.body.classList.remove('is-admin-view');
                if (mainDesktopHeader) mainDesktopHeader.style.removeProperty('display');
                if (mainMobileHeader) mainMobileHeader.style.removeProperty('display');
                if (deskNavMenu) deskNavMenu.style.removeProperty('display');
                if (deskActionMenu) deskActionMenu.style.removeProperty('display');
                if (mobileBottomNav) {
                    const isAppRoute = window.location.pathname === '/app' || 
                                       window.location.pathname.startsWith('/app/') || 
                                       window.location.pathname.endsWith('app.html');
                    const isStandalone = document.body.classList.contains('is-pwa-standalone') || 
                                         (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
                    if (isAppRoute || isStandalone) {
                        mobileBottomNav.style.setProperty('display', 'flex', 'important');
                    } else {
                        mobileBottomNav.style.setProperty('display', 'none', 'important');
                    }
                }
                if (mainFooter) mainFooter.style.removeProperty('display');
            }

            if (tabId === 'alumni') {
                loadAlumniTestimonials();
            }
            if (tabId === 'form-alumni') {
                initWilayah();
            }
            if (tabId === 'quran-index') {
                fetchQuranList();
            } else if (tabId === 'maulid-index') {
                renderMaulidIndex();
            } else if (tabId === 'pengaturan') {
                if (typeof ASNIdentity !== 'undefined' && typeof ASNIdentity.renderAccountCenterUI === 'function') {
                    ASNIdentity.renderAccountCenterUI();
                }
            } else if (tabId === 'notifikasi') {
                loadNotifikasi();
            } else if (tabId === 'beranda') {
                checkHomePosterPopup();
            } else if (tabId === 'jadwal-sholat') {
                if (typeof ASNJadwalSholat !== 'undefined') {
                    ASNJadwalSholat.init();
                }
            } else if (tabId === 'kompas-kiblat') {
                if (typeof MubarokahKiblat !== 'undefined') {
                    MubarokahKiblat.init();
                } else if (typeof ASNKiblat !== 'undefined') {
                    ASNKiblat.init();
                }
            } else if (tabId === 'manaqib') {
                if (typeof renderManaqibContent === 'function') {
                    renderManaqibContent();
                }
            } else if (tabId === 'kalender') {
                if (typeof renderCalendar === 'function') {
                    renderCalendar();
                }
            } else if (tabId === 'galeri') {
                if (typeof loadPengaturan === 'function') {
                    loadPengaturan();
                }
            }

            // Nav Mobile Mapping
            const PARENT_MOB_MAP = {
                'beranda': 'mobile-nav-beranda',
                'kabar': 'mobile-nav-kabar',
                'detail-berita': 'mobile-nav-kabar',
                'ibadah': 'mobile-nav-ibadah',
                'quran-index': 'mobile-nav-ibadah',
                'quran-detail': 'mobile-nav-ibadah',
                'quran-page': 'mobile-nav-ibadah',
                'maulid-hub': 'mobile-nav-ibadah',
                'maulid-index': 'mobile-nav-ibadah',
                'maulid-detail': 'mobile-nav-ibadah',
                'burdah-index': 'mobile-nav-ibadah',
                'burdah-detail': 'mobile-nav-ibadah',
                'tahlil-yasin': 'mobile-nav-ibadah',
                'jadwal-sholat': 'mobile-nav-ibadah',
                'kompas-kiblat': 'mobile-nav-ibadah',
                'wirid-hub': 'mobile-nav-ibadah',
                'manaqib': 'mobile-nav-ibadah',
                'doa-hub': 'mobile-nav-ibadah',
                'tutorial-ibadah-hub': 'mobile-nav-ibadah',
                'kalender': 'mobile-nav-kalender',
                'pengaturan': 'mobile-nav-pengaturan',
                'admin': 'mobile-nav-pengaturan'
            };

            document.querySelectorAll('.nav-mob-btn').forEach(btn => {
                btn.classList.remove('text-emerald-300', 'font-bold');
                btn.classList.add('text-white/80');
            });
            const targetMobId = PARENT_MOB_MAP[tabId];
            if (targetMobId) {
                const activeMobBtn = document.getElementById(targetMobId);
                if (activeMobBtn) {
                    activeMobBtn.classList.remove('text-white/80');
                    activeMobBtn.classList.add('text-emerald-300', 'font-bold');
                }
            }

            // Nav Desktop Mapping (Hubungkan submenu ke tombol induk di header)
            const PARENT_DESK_MAP = {
                'beranda': 'desk-nav-beranda',
                'profil': 'desk-nav-profil',
                'sejarah-berdirinya': 'desk-nav-profil',
                'tujuan-visi-misi': 'desk-nav-profil',
                'struktur-kepengurusan': 'desk-nav-profil',
                'program-pilihan': 'desk-nav-program-pilihan',
                'ma-tahfidz': 'desk-nav-program-pilihan',
                'sd-islam': 'desk-nav-program-pilihan',
                'tahfidz-anak': 'desk-nav-program-pilihan',
                'reguler-putra-putri': 'desk-nav-program-pilihan',
                'dewasa-putra': 'desk-nav-program-pilihan',
                'tahfidz-dewasa': 'desk-nav-program-pilihan',
                'dewasa-putri': 'desk-nav-program-pilihan',
                'jadwal-kegiatan': 'desk-nav-jadwal-kegiatan',
                'unit-kegiatan': 'desk-nav-jadwal-kegiatan',
                'alumni': 'desk-nav-jadwal-kegiatan',
                'form-alumni': 'desk-nav-jadwal-kegiatan',
                'poskestren': 'desk-nav-jadwal-kegiatan',
                'kabar': 'desk-nav-berita',
                'detail-berita': 'desk-nav-berita',
                'layanan-hub': 'desk-nav-layanan-hub',
                'galeri': 'desk-nav-layanan-hub',
                'kalender': 'desk-nav-layanan-hub',
                'ibadah': 'desk-nav-layanan-hub',
                'jadwal-sholat': 'desk-nav-layanan-hub',
                'maulid-hub': 'desk-nav-layanan-hub',
                'maulid-index': 'desk-nav-layanan-hub',
                'maulid-detail': 'desk-nav-layanan-hub',
                'burdah-index': 'desk-nav-layanan-hub',
                'burdah-detail': 'desk-nav-layanan-hub',
                'tahlil-yasin': 'desk-nav-layanan-hub',
                'quran-index': 'desk-nav-layanan-hub',
                'quran-detail': 'desk-nav-layanan-hub',
                'quran-page': 'desk-nav-layanan-hub'
            };

            document.querySelectorAll('.nav-desk-btn').forEach(btn => {
                btn.classList.remove('bg-teal-800', 'bg-brand-800', 'text-white', 'shadow-sm');
                btn.classList.add('text-slate-700', 'dark:text-slate-200', 'hover:text-teal-700', 'hover:bg-slate-100');
            });
            const targetDeskId = PARENT_DESK_MAP[tabId];
            if (targetDeskId) {
                const activeDeskBtn = document.getElementById(targetDeskId);
                if (activeDeskBtn) {
                    activeDeskBtn.classList.remove('text-slate-700', 'dark:text-slate-200', 'hover:text-teal-700', 'hover:bg-slate-100');
                    activeDeskBtn.classList.add('bg-teal-800', 'text-white', 'shadow-sm');
                }
            }
            closeMobileDrawer();

            if (typeof window.refreshScrollAnimations === 'function') {
                window.refreshScrollAnimations(targetTab);
            }

            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        const NEWS_CACHE_KEY = 'mubarokah_cached_news';

        async function loadNews() {
            // Cek apakah ada data awal berita yang disuntikkan dari Serverless Function (SSR)
            if (typeof window !== 'undefined' && window.__INITIAL_NEWS__ && typeof window.__INITIAL_NEWS__ === 'object') {
                const initNews = window.__INITIAL_NEWS__;
                if (!mockNewsData.some(n => n.news_id === initNews.news_id || n.slug === initNews.slug)) {
                    mockNewsData.unshift(initNews);
                }
            }

            // SWR: Tampilkan cache secepat kilat (0ms) agar pengguna langsung melihat data riil tanpa jeda atau dummy mock
            try {
                const cached = localStorage.getItem(NEWS_CACHE_KEY);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        // Gabungkan dengan __INITIAL_NEWS__ jika ada
                        if (typeof window !== 'undefined' && window.__INITIAL_NEWS__) {
                            const initNews = window.__INITIAL_NEWS__;
                            if (!parsed.some(n => n.news_id === initNews.news_id || n.slug === initNews.slug)) {
                                parsed.unshift(initNews);
                            }
                        }
                        mockNewsData = parsed;
                        renderAllNewsViews(mockNewsData);
                        checkPendingNewsRoute();
                    }
                }
            } catch (e) {
                console.warn('[loadNews] Error parsing local cache:', e);
            }

            // SWR: Ambil data dari Supabase terlebih dahulu (Strangler Fig Pattern)
            if (typeof MubarokahSupabase !== 'undefined' && MubarokahSupabase.isEnabled()) {
                try {
                    const sbNews = await MubarokahSupabase.fetchNews();
                    if (Array.isArray(sbNews) && sbNews.length > 0) {
                        mockNewsData = sbNews;
                        try {
                            localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(sbNews));
                        } catch (storeErr) {}
                        renderAllNewsViews(mockNewsData);
                        checkPendingNewsRoute();
                        return;
                    }
                } catch (sbErr) {
                    console.warn("[loadNews] Supabase fetch error, fallback ke Apps Script:", sbErr);
                }
            }

            if (!isApiConfigured()) {
                renderAllNewsViews(mockNewsData);
                checkPendingNewsRoute();
                return;
            }

            try {
                const response = await apiGet("getKabar");
                if (response && response.status === "success" &&
                    Array.isArray(response.data) && response.data.length > 0) {
                    mockNewsData = response.data;
                    try {
                        localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(response.data));
                    } catch (storeErr) {}
                }
                renderAllNewsViews(mockNewsData);
                checkPendingNewsRoute();
            } catch (err) {
                console.error("Gagal memuat berita via API:", err);
                renderAllNewsViews(mockNewsData);
                checkPendingNewsRoute();
            }
        }

        function checkPendingNewsRoute() {
            const path = window.location.pathname.replace(/\/+$/, '') || '/';
            const params = new URLSearchParams(window.location.search);
            if (path.startsWith('/berita/') || params.get('id')) {
                handleClientRouting();
            }
        }

        function renderAllNewsViews(newsArray) {
            renderNews(newsArray);
            renderHeadlineNews(newsArray);
            if (typeof renderAdminNewsList === 'function') {
                renderAdminNewsList();
            }
        }

        function renderNews(newsArray) {
            const gridContainer = document.getElementById('news-grid-container');
            if (!gridContainer) return;
            gridContainer.innerHTML = "";

            newsArray.forEach((news, idx) => {
                const card = document.createElement('article');
                card.className = "bg-slate-50 dark:bg-[#15202d] hover:bg-emerald-50/50 dark:hover:bg-[#1c2836] p-4 rounded-2xl border border-slate-100 dark:border-[#253447] hover:border-brand-100 dark:hover:border-emerald-500/40 flex flex-col gap-3 cursor-pointer group transition duration-200";
                card.onclick = () => bacaBerita(news.news_id || news.slug);

                const defaultNewsImage = "assets/img/hero-santri.webp";
                const imgSource = (news.gambar && String(news.gambar).trim()) ? news.gambar : defaultNewsImage;
                const imgHtml = `<img src="${imgSource}" alt="${escapeHtml(news.judul)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" onerror="this.onerror=null;this.src='${defaultNewsImage}';">`;

                const formattedViews = (Number(news.views) || 0).toLocaleString('id-ID');

                card.innerHTML = `
                    <div class="w-full h-40 sm:h-44 bg-brand-800 rounded-xl relative flex items-center justify-center overflow-hidden">
                        ${imgHtml}
                        <span class="absolute top-2.5 left-2.5 bg-brand-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">${news.kategori}</span>
                    </div>
                    <div class="space-y-1.5">
                        <div class="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-400 dark:text-slate-400">
                            <span><i class="fa-solid fa-calendar mr-1"></i> ${news.tanggal}</span>
                            <span>•</span>
                            <span class="text-brand-700 dark:text-emerald-400 font-bold">${news.penulis}</span>
                            <span>•</span>
                            <span class="text-slate-500 dark:text-slate-400 font-medium"><i class="fa-solid fa-eye mr-1 text-emerald-600 dark:text-emerald-400"></i> ${formattedViews}</span>
                        </div>
                        <h3 class="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition line-clamp-2 leading-snug">
                            ${news.judul}
                        </h3>
                        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-300 line-clamp-2 leading-relaxed">
                            ${news.ringkasan}
                        </p>
                    </div>
                `;
                gridContainer.appendChild(card);
            });
        }

        function renderHeadlineNews(newsArray) {
            const containerMobile = document.getElementById('headline-news-container');
            const containerDesktop = document.getElementById('headline-news-container-desktop');
            const topHeadline = newsArray.slice(0, 3);
            const defaultThumb = "assets/img/hero-santri.webp";

            // Mobile Render (bisa untuk beranda-mobile-landing dan beranda-mobile-app)
            const mobileContainers = [
                document.getElementById('headline-news-container'),
                document.getElementById('headline-news-container-app')
            ].filter(Boolean);

            mobileContainers.forEach(containerMobile => {
                containerMobile.innerHTML = "";
                topHeadline.forEach((news, idx) => {
                    const item = document.createElement('article');
                    item.className = `flex items-center justify-between gap-3 ${idx < topHeadline.length - 1 ? 'border-b border-slate-100 dark:border-[#253447] pb-4' : ''} cursor-pointer group`;
                    item.onclick = () => bacaBerita(news.news_id || news.slug);
                    const thumbSrc = news.gambar || defaultThumb;
                    const formattedViews = (Number(news.views) || 0).toLocaleString('id-ID');
                    item.innerHTML = `
                        <div class="space-y-1.5 flex-1 min-w-0">
                            <div class="flex items-center gap-2">
                                <span class="inline-block px-2.5 py-0.5 bg-emerald-700 text-white text-[9px] font-extrabold rounded-md uppercase tracking-wider">${news.kategori}</span>
                                <span class="text-[11px] text-slate-400 dark:text-slate-400 font-medium"><i class="fa-solid fa-eye mr-1 text-emerald-600 dark:text-emerald-400"></i> ${formattedViews}</span>
                            </div>
                            <h4 class="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition line-clamp-2 leading-snug">
                                ${news.judul}
                            </h4>
                        </div>
                        <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden shrink-0 border border-slate-100 dark:border-[#253447] bg-slate-100 dark:bg-[#1c2836]">
                            <img src="${thumbSrc}" alt="${news.judul}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
                        </div>
                    `;
                    containerMobile.appendChild(item);
                });
            });

            // Desktop Render
            if (containerDesktop) {
                containerDesktop.innerHTML = "";
                if (topHeadline.length > 0) {
                    const bigNews = topHeadline[0];
                    const bigThumb = bigNews.gambar || defaultThumb;
                    const plainContent = (bigNews.ringkasan || bigNews.isi || "").replace(/<[^>]*>?/gm, '');
                    const bigViews = (Number(bigNews.views) || 0).toLocaleString('id-ID');

                    let html = `
                        <!-- Featured Big News (Ar-Rawdhah Editorial Style) -->
                        <div class="group cursor-pointer bg-white dark:bg-[#15202d] rounded-2xl border border-slate-200/90 dark:border-[#253447] shadow-[0_4px_16px_rgba(0,0,0,0.04)] hover:shadow-xl transition-all duration-300 overflow-hidden" onclick="bacaBerita('${bigNews.news_id || bigNews.slug}')">
                            <div class="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                                <img src="${bigThumb}" alt="${escapeHtml(bigNews.judul)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                                <div class="absolute top-3.5 left-3.5">
                                    <span class="px-3 py-1 rounded-full bg-[#022c22]/90 backdrop-blur-md text-white text-[11px] font-bold shadow-md uppercase tracking-wider">${escapeHtml(bigNews.kategori)}</span>
                                </div>
                            </div>
                            <div class="p-5 sm:p-6 space-y-2.5">
                                <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                                    <i class="fa-regular fa-calendar text-[#022c22] dark:text-emerald-400"></i>
                                    <span>${escapeHtml(bigNews.tanggal || 'Terkini')}</span>
                                    <span>•</span>
                                    <span><i class="fa-solid fa-eye text-[#022c22] dark:text-emerald-400 mr-1"></i> ${bigViews} pembaca</span>
                                </div>
                                <h4 class="font-extrabold text-base sm:text-lg text-[#022c22] dark:text-white group-hover:text-emerald-700 transition-colors leading-snug line-clamp-2">
                                    ${escapeHtml(bigNews.judul)}
                                </h4>
                                <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                                    ${escapeHtml(plainContent)}
                                </p>
                                <div class="pt-3 border-t border-slate-100 dark:border-[#253447] flex items-center justify-between">
                                    <span class="inline-flex items-center gap-1.5 text-xs font-bold text-[#022c22] dark:text-emerald-400 group-hover:translate-x-1 transition-transform">
                                        <span>Baca Selengkapnya</span>
                                        <i class="fa-solid fa-arrow-right text-[11px]"></i>
                                    </span>
                                    <span class="text-[11px] text-slate-400">3 menit baca</span>
                                </div>
                            </div>
                        </div>
                    `;

                    if (topHeadline.length > 1) {
                        html += `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">`;
                        for (let i = 1; i < topHeadline.length; i++) {
                            const smallNews = topHeadline[i];
                            const smallThumb = smallNews.gambar || defaultThumb;
                            const smallViews = (Number(smallNews.views) || 0).toLocaleString('id-ID');
                            html += `
                                <div onclick="bacaBerita('${smallNews.news_id || smallNews.slug}')"
                                    class="group cursor-pointer bg-white dark:bg-[#15202d] p-4 rounded-2xl border border-slate-200/80 dark:border-[#253447] shadow-xs hover:shadow-md hover:border-emerald-300 transition-all flex gap-3.5 items-center">
                                    <div class="relative w-20 h-20 sm:w-22 sm:h-22 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                                        <img src="${smallThumb}" alt="${escapeHtml(smallNews.judul)}" class="w-full h-full object-cover group-hover:scale-108 transition-transform duration-300">
                                    </div>
                                    <div class="flex-1 min-w-0 space-y-1">
                                        <div class="flex items-center gap-2 text-[10.5px] text-slate-500 font-medium">
                                            <span class="px-2 py-0.5 rounded-md font-bold uppercase text-[9.5px] bg-emerald-50 text-emerald-800">${escapeHtml(smallNews.kategori)}</span>
                                            <span>${escapeHtml(smallNews.tanggal || '')}</span>
                                        </div>
                                        <h5 class="font-bold text-xs text-slate-800 dark:text-slate-100 group-hover:text-[#022c22] dark:group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
                                            ${escapeHtml(smallNews.judul)}
                                        </h5>
                                    </div>
                                </div>
                            `;
                        }
                        html += `</div>`;
                    }
                    containerDesktop.innerHTML = html;
                }
            }

        }

        // ==================== KONTROL UKURAN FONT BACA BERITA ====================
        let currentNewsFontSizeIndex = (() => {
            try {
                const saved = localStorage.getItem('mubarokah_news_font_size');
                return saved !== null ? parseInt(saved, 10) : 1; // Default index 1 (Nyaman)
            } catch (e) {
                return 1;
            }
        })();

        const newsFontSizes = [
            { bodyClass: 'text-[15px] sm:text-base leading-[1.8]', label: 'Normal' },
            { bodyClass: 'text-base sm:text-lg leading-[1.85]', label: 'Nyaman' },
            { bodyClass: 'text-lg sm:text-xl leading-[1.9]', label: 'Besar' },
            { bodyClass: 'text-xl sm:text-2xl leading-[2]', label: 'Ekstra Besar' }
        ];

        function applyNewsFontSize() {
            const bodyEl = document.getElementById('detail-news-body');
            if (!bodyEl) return;
            newsFontSizes.forEach(s => {
                s.bodyClass.split(' ').forEach(cls => {
                    if (cls.trim()) bodyEl.classList.remove(cls.trim());
                });
            });
            const current = newsFontSizes[currentNewsFontSizeIndex] || newsFontSizes[1];
            current.bodyClass.split(' ').forEach(cls => {
                if (cls.trim()) bodyEl.classList.add(cls.trim());
            });
        }

        function changeNewsFontSize(delta) {
            const nextIndex = currentNewsFontSizeIndex + delta;
            if (nextIndex >= 0 && nextIndex < newsFontSizes.length) {
                currentNewsFontSizeIndex = nextIndex;
                applyNewsFontSize();
                try {
                    localStorage.setItem('mubarokah_news_font_size', String(currentNewsFontSizeIndex));
                } catch(e) {}
                if (typeof showToast === 'function') {
                    showToast(`Ukuran teks baca: ${newsFontSizes[currentNewsFontSizeIndex].label}`);
                }
            }
        }
        window.changeNewsFontSize = changeNewsFontSize;

        function formatNewsArticleBody(rawContent) {
            if (!rawContent) return '';

            // 1. Normalisasi newline
            let text = String(rawContent).replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
            if (!text) return '';

            // 2. Escape HTML untuk mencegah XSS jika ada karakter script/markup asing
            let safe = (typeof escapeHtml === 'function') ? escapeHtml(text) : String(text)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');

            // 3. Konversi tag HTML dasar yang mungkin ditulis langsung atau terbawa
            safe = safe.replace(/&lt;b&gt;(.*?)&lt;\/b&gt;/gi, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>');
            safe = safe.replace(/&lt;strong&gt;(.*?)&lt;\/strong&gt;/gi, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>');
            safe = safe.replace(/&lt;i&gt;(.*?)&lt;\/i&gt;/gi, '<em class="italic">$1</em>');
            safe = safe.replace(/&lt;em&gt;(.*?)&lt;\/em&gt;/gi, '<em class="italic">$1</em>');

            // 4. Parsing Markdown Bold: **teks**
            safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>');

            // 5. Parsing Markdown Italic: *teks* atau _teks_
            safe = safe.replace(/(^|[^\*])\*([^\*\n]+?)\*([^\*]|$)/g, '$1<em class="italic">$2</em>$3');
            safe = safe.replace(/(^|[^_])_([^_\n]+?)_([^_]|$)/g, '$1<em class="italic">$2</em>$3');

            // 6. Parsing Sub-judul: ### Judul atau ## Judul
            safe = safe.replace(/^(?:###|##)\s*(.+)$/gm, '___HEADING___$1___ENDHEADING___');

            // 7. Pecah blok paragraf (dipisahkan oleh 2 baris baru atau lebih)
            const blocks = safe.split(/\n\s*\n/);
            const resultBlocks = [];

            for (let block of blocks) {
                block = block.trim();
                if (!block) continue;

                const lines = block.split('\n');
                let hasSpecial = lines.some(l => /^[-*•]\s+/.test(l.trim()) || /^___HEADING___/.test(l.trim()));

                if (hasSpecial) {
                    let listHtml = [];
                    let inUl = false;
                    for (let line of lines) {
                        const trimmed = line.trim();
                        if (/^___HEADING___/.test(trimmed)) {
                            if (inUl) {
                                listHtml.push('</ul>');
                                inUl = false;
                            }
                            const hText = trimmed.replace('___HEADING___', '').replace('___ENDHEADING___', '');
                            listHtml.push('<h4 class="text-base sm:text-lg font-bold text-emerald-800 dark:text-emerald-400 mt-5 mb-2 flex items-center gap-2"><i class="fa-solid fa-bookmark text-emerald-600 text-xs"></i> ' + hText + '</h4>');
                            continue;
                        }

                        const m = trimmed.match(/^[-*•]\s+(.+)$/);
                        if (m) {
                            if (!inUl) {
                                listHtml.push('<ul class="list-disc pl-5 my-2.5 space-y-1.5 text-slate-800 dark:text-slate-200">');
                                inUl = true;
                            }
                            listHtml.push('  <li class="leading-relaxed">' + m[1] + '</li>');
                        } else {
                            if (inUl) {
                                listHtml.push('</ul>');
                                inUl = false;
                            }
                            if (trimmed) {
                                listHtml.push('<p class="mb-2.5 leading-relaxed">' + trimmed + '</p>');
                            }
                        }
                    }
                    if (inUl) listHtml.push('</ul>');
                    resultBlocks.push(listHtml.join('\n'));
                } else {
                    // Paragraf biasa: pertahankan single newline dengan <br>
                    const pContent = block.replace(/\n/g, '<br>');
                    resultBlocks.push('<p class="mb-3.5 leading-relaxed">' + pContent + '</p>');
                }
            }

            return resultBlocks.join('\n');
        }
        window.formatNewsArticleBody = formatNewsArticleBody;

        function bacaBerita(id, skipHistory = false) {
            // 1. Cek apakah ada data awal berita dari SSR
            if (typeof window !== 'undefined' && window.__INITIAL_NEWS__ && typeof window.__INITIAL_NEWS__ === 'object') {
                const initNews = window.__INITIAL_NEWS__;
                if (!mockNewsData.some(n => n.news_id === initNews.news_id || n.slug === initNews.slug)) {
                    mockNewsData.unshift(initNews);
                }
            }

            let news = mockNewsData.find(n => n.news_id === id || n.slug === id);

            // 2. Coba cari di cache localStorage jika belum ada di memori
            if (!news) {
                try {
                    const cached = localStorage.getItem(NEWS_CACHE_KEY);
                    if (cached) {
                        const parsed = JSON.parse(cached);
                        if (Array.isArray(parsed)) {
                            news = parsed.find(n => n.news_id === id || n.slug === id);
                            if (news && !mockNewsData.some(n => n.news_id === news.news_id)) {
                                mockNewsData.push(news);
                            }
                        }
                    }
                } catch (e) {}
            }

            // 3. Jika masih belum ditemukan, tampilkan skeleton loading pada halaman detail berita
            if (!news) {
                const activeTabEl = document.querySelector('.tab-content:not(.hidden)');
                if (activeTabEl && activeTabEl.id !== 'page-detail-berita') {
                    previousTabBeforeNews = activeTabEl.id.replace('page-', '');
                }
                const titleEl = document.getElementById('detail-news-title');
                if (titleEl) titleEl.innerText = "Memuat Warta Pesantren...";
                const bodyEl = document.getElementById('detail-news-body');
                if (bodyEl) {
                    bodyEl.innerHTML = `
                        <div class="py-16 text-center space-y-3">
                            <i class="fa-solid fa-circle-notch fa-spin text-3xl text-emerald-600 dark:text-emerald-400"></i>
                            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Mengambil naskah warta dari server pesantren...</p>
                        </div>
                    `;
                }
                switchTab('detail-berita');
                return;
            }

            if (!skipHistory) {
                const isAppContext = window.location.pathname.startsWith('/app') || window.location.pathname.endsWith('app.html');
                const canonicalUrl = isAppContext ? `/app/berita/${news.slug}` : `/berita/${news.slug}`;
                if (window.location.pathname !== canonicalUrl) {
                    window.history.pushState({ id: news.news_id }, news.judul, canonicalUrl);
                }
            }

            const activeTabEl = document.querySelector('.tab-content:not(.hidden)');
            if (activeTabEl && activeTabEl.id !== 'page-detail-berita') {
                previousTabBeforeNews = activeTabEl.id.replace('page-', '');
            }

            document.getElementById('detail-news-title').innerText = news.judul || '';
            document.getElementById('detail-news-badge').innerText = news.kategori || 'Kabar';
            document.getElementById('detail-news-date').innerHTML = `<i class="fa-solid fa-calendar mr-1.5 text-emerald-600 dark:text-emerald-400"></i> ${news.tanggal || '-'}`;
            document.getElementById('detail-news-author').innerText = news.penulis || 'Admin';

            // Tampilkan jumlah pembaca/view saat ini
            const viewsEl = document.getElementById('detail-news-views-count');
            if (viewsEl) {
                viewsEl.innerText = (Number(news.views) || 0).toLocaleString('id-ID');
            }

            // Catat view baru per session browser untuk mencegah spam
            const sessionKey = 'viewed_news_' + (news.news_id || news.slug);
            if (!sessionStorage.getItem(sessionKey)) {
                sessionStorage.setItem(sessionKey, '1');
                news.views = (Number(news.views) || 0) + 1;
                if (viewsEl) {
                    viewsEl.innerText = news.views.toLocaleString('id-ID');
                }
                try {
                    localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(mockNewsData));
                } catch (e) {}

                // Kirim increment ke backend
                if (isApiConfigured()) {
                    apiPost("incrementNewsView", { news_id: news.news_id || news.slug })
                        .then(res => {
                            if (res && res.success && typeof res.views === 'number') {
                                news.views = res.views;
                                if (viewsEl) {
                                    viewsEl.innerText = res.views.toLocaleString('id-ID');
                                }
                                try {
                                    localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(mockNewsData));
                                } catch (e) {}
                            }
                        })
                        .catch(err => console.warn('[incrementNewsView] silent error:', err));
                }
            }

            const summaryBox = document.getElementById('detail-news-summary-box');
            const summaryEl = document.getElementById('detail-news-summary');
            if (news.ringkasan && news.ringkasan.trim() !== '') {
                summaryEl.innerText = news.ringkasan;
                summaryBox.classList.remove('hidden');
            } else {
                summaryBox.classList.add('hidden');
            }

            document.getElementById('detail-news-body').innerHTML = formatNewsArticleBody(news.isi || '');

            const imgEl = document.getElementById('detail-news-img');
            const imgContainer = document.getElementById('detail-news-img-container');
            if (news.gambar && news.gambar.trim() !== '') {
                imgEl.src = news.gambar;
                imgEl.onerror = function() {
                    imgContainer.classList.add('hidden');
                };
                imgContainer.classList.remove('hidden');
            } else {
                imgContainer.classList.add('hidden');
            }

            applyNewsFontSize();
            switchTab('detail-berita');
        }

        function kembaliDariBerita() {
            if (window.location.pathname.startsWith('/berita/')) {
                window.history.pushState(null, '', '/');
            } else if (window.location.pathname.startsWith('/app/berita/')) {
                window.history.pushState(null, '', '/app/berita');
            }
            switchTab(previousTabBeforeNews || (window.location.pathname.startsWith('/app') ? 'kabar' : 'beranda'));
        }

        // ==================== SLIDER BANNER BERANDA (OPTIMIZED SWR) ====================
        const defaultMubarokahBanners = [
            {
                id: 'banner-01',
                nama: 'Halaqah Tahfidzul Qur\'an',
                gambar: 'https://res.cloudinary.com/wnfvwyak/image/upload/v1790920911/byr3zh2wjn2i69gh9pae.jpg',
                tipeAksi: 'tab',
                targetAksi: 'profil',
                urutan: 1,
                status: 'Aktif'
            },
            {
                id: 'banner-02',
                nama: 'Gedung & Masjid Jami\'',
                gambar: 'https://res.cloudinary.com/wnfvwyak/image/upload/v1790918867/cxzwtkmktykpr69bfgod.jpg',
                tipeAksi: 'tab',
                targetAksi: 'galeri',
                urutan: 2,
                status: 'Aktif'
            },
            {
                id: 'banner-03',
                nama: 'Kompleks Asrama Santri',
                gambar: 'https://res.cloudinary.com/wnfvwyak/image/upload/v1790918503/rqytgghfzti7rflurav6.jpg',
                tipeAksi: 'tab',
                targetAksi: 'profil',
                urutan: 3,
                status: 'Aktif'
            }
        ];

        if (typeof mockBannerData === 'undefined') {
            window.mockBannerData = defaultMubarokahBanners;
        } else {
            mockBannerData = defaultMubarokahBanners;
        }

        const MAIN_BANNER_CACHE_KEY = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.storage && APP_CONFIG.storage.keys)
            ? APP_CONFIG.storage.keys.bannerCache
            : 'mubarokah_banner_cache';

        function optimizeImageUrl(url, width = 1000) {
            if (!url || typeof url !== 'string') return '';
            // Google Drive direct link
            if (url.includes('googleusercontent.com/d/') || url.includes('drive.google.com/file/d/')) {
                const idMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
                if (idMatch && idMatch[1]) {
                    return `https://lh3.googleusercontent.com/d/${idMatch[1]}=w${width}`;
                }
            }
            // Google Drive direct user content
            if (url.includes('googleusercontent.com') && !url.includes('/d/')) {
                const cleanUrl = url.split('=')[0];
                return `${cleanUrl}=w${width}-rw`;
            }
            // Unsplash images
            if (url.includes('images.unsplash.com')) {
                try {
                    const u = new URL(url);
                    u.searchParams.set('auto', 'format');
                    u.searchParams.set('fit', 'crop');
                    u.searchParams.set('q', '80');
                    u.searchParams.set('w', String(width));
                    return u.toString();
                } catch (e) {
                    return url;
                }
            }
            return url;
        }

        async function loadBanners() {
            // 1. STALE: Coba render secepat kilat dari cache lokal jika ada
            try {
                const cached = localStorage.getItem(MAIN_BANNER_CACHE_KEY);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        mockBannerData = parsed;
                        renderHeroSlider();
                        if (typeof renderAdminBannerList === 'function') renderAdminBannerList();
                    }
                } else if (Array.isArray(mockBannerData) && mockBannerData.length > 0) {
                    renderHeroSlider();
                    if (typeof renderAdminBannerList === 'function') renderAdminBannerList();
                }
            } catch (e) {
                console.warn("Gagal membaca cache banner:", e);
            }

            // 2. REVALIDATE (STRANGLER FIG): Ambil data dari Supabase terlebih dahulu
            if (typeof MubarokahSupabase !== 'undefined' && MubarokahSupabase.isEnabled()) {
                try {
                    const sbBanners = await MubarokahSupabase.fetchBanners();
                    if (Array.isArray(sbBanners) && sbBanners.length > 0) {
                        const newDataStr = JSON.stringify(sbBanners);
                        const oldDataStr = localStorage.getItem(MAIN_BANNER_CACHE_KEY);

                        localStorage.setItem(MAIN_BANNER_CACHE_KEY, newDataStr);
                        mockBannerData = sbBanners;

                        // Update UI jika ada perubahan data dari cache sebelumnya
                        if (newDataStr !== oldDataStr) {
                            renderHeroSlider();
                            if (typeof renderAdminBannerList === 'function') renderAdminBannerList();
                        } else {
                            if (typeof syncHeroBannerShowcase === 'function') {
                                syncHeroBannerShowcase(sbBanners.filter(b => b.status === "Aktif"));
                            }
                        }
                        return; // Berhasil dimuat dari Supabase
                    }
                } catch (sbErr) {
                    console.warn("[loadBanners] Supabase fetch error, fallback ke Apps Script:", sbErr);
                }
            }

            if (!isApiConfigured()) return;

            // 2. REVALIDATE: Ambil data segar dari backend di background
            try {
                const response = await apiGet("getBanner");
                if (response && response.status === "success" &&
                    Array.isArray(response.data) && response.data.length > 0) {
                    const newDataStr = JSON.stringify(response.data);
                    const oldDataStr = localStorage.getItem(MAIN_BANNER_CACHE_KEY);

                    localStorage.setItem(MAIN_BANNER_CACHE_KEY, newDataStr);
                    mockBannerData = response.data;

                    // Update UI jika ada perubahan data dari cache sebelumnya
                    if (newDataStr !== oldDataStr) {
                        renderHeroSlider();
                        if (typeof renderAdminBannerList === 'function') renderAdminBannerList();
                    } else {
                        if (typeof syncHeroBannerShowcase === 'function') {
                            syncHeroBannerShowcase(response.data.filter(b => b.status === "Aktif"));
                        }
                    }
                }
            } catch (err) {
                console.error("Gagal memuat banner via API:", err);
            }
        }

        function renderHeroSlider() {
            const isDesktop = window.innerWidth >= 768;
            const sliderPairs = [
                {
                    slider: document.getElementById('hero-slider-container'),
                    dots: document.getElementById('hero-dots-container'),
                    type: 'mobile'
                },
                {
                    slider: document.getElementById('hero-slider-container-app'),
                    dots: document.getElementById('hero-dots-container-app'),
                    type: 'mobile'
                },
                {
                    slider: document.getElementById('hero-slider-container-desktop'),
                    dots: document.getElementById('hero-dots-container-desktop'),
                    type: 'desktop'
                }
            ];

            const activeBanners = mockBannerData.filter(b => b.status === "Aktif");
            if (typeof syncHeroBannerShowcase === 'function') {
                syncHeroBannerShowcase(activeBanners);
            }
            const labelMap = { ppdb: 'Pendaftaran', kabar: 'Berita', 'program-pilihan': 'Program', profil: 'Profil', galeri: 'Galeri', alumni: 'Alumni', beranda: 'Beranda', 'jadwal-kegiatan': 'Jadwal', 'unit-kegiatan': 'Unit', poskestren: 'Poskestren' };

            sliderPairs.forEach(({ slider, dots, type }) => {
                if (!slider || !dots) return;

                if (activeBanners.length === 0) {
                    const emptyClass = type === 'desktop'
                        ? 'w-full h-full flex items-center justify-center text-emerald-400/60 text-xs italic'
                        : 'w-full h-full flex items-center justify-center text-slate-400 text-xs italic bg-slate-100 dark:bg-[#15202d]';
                    slider.innerHTML = `<div class="${emptyClass}">Belum ada banner aktif.</div>`;
                    dots.innerHTML = "";
                    return;
                }

                slider.innerHTML = "";
                dots.innerHTML = "";

                const isCurrentViewport = (type === 'desktop' && isDesktop) || (type === 'mobile' && !isDesktop);
                const targetWidth = type === 'desktop' ? 1200 : 750;

                activeBanners.forEach((banner, idx) => {
                    const slideDiv = document.createElement('div');
                    slideDiv.className = `hero-slide absolute inset-0 transition-opacity duration-500 cursor-pointer ${idx === 0 ? 'opacity-100' : 'opacity-0'}`;

                    if (banner.tipeAksi === "tab" && banner.targetAksi) {
                        slideDiv.onclick = () => switchTab(banner.targetAksi);
                    } else if (banner.tipeAksi === "url" && banner.targetAksi) {
                        slideDiv.onclick = () => window.open(banner.targetAksi, '_blank');
                    }

                    const optImgUrl = optimizeImageUrl(banner.gambar, targetWidth);
                    // Atribut prioritas pemuatan:
                    // Slide 0 pada viewport aktif: eager + high priority untuk LCP instan
                    // Slide lainnya atau viewport tersembunyi: lazy loading
                    const isEager = isCurrentViewport && idx === 0;
                    const loadingAttr = isEager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';

                    if (type === 'desktop') {
                        const label = banner.tipeAksi === 'tab' ? (labelMap[banner.targetAksi] || banner.targetAksi || 'Info') : (banner.tipeAksi === 'url' ? 'Tautan' : 'Info');
                        slideDiv.innerHTML = `
                            <img src="${optImgUrl}" alt="${escapeHtml(banner.nama)}" class="w-full h-full object-cover" ${loadingAttr} decoding="async">
                            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-6">
                                <div>
                                    <span class="px-2.5 py-1 rounded bg-emerald-500 text-xs font-bold text-slate-950 uppercase">${escapeHtml(label)}</span>
                                    <p class="text-sm font-medium text-white mt-1">${escapeHtml(banner.nama)}</p>
                                </div>
                            </div>`;
                    } else {
                        slideDiv.innerHTML = `<img src="${optImgUrl}" alt="${escapeHtml(banner.nama)}" class="w-full h-full object-cover" ${loadingAttr} decoding="async">`;
                    }

                    slider.appendChild(slideDiv);

                    const dotBtn = document.createElement('button');
                    dotBtn.className = `hero-dot rounded-full transition-all duration-300 ${idx === 0 ? 'w-2.5 h-2.5 bg-brand-700 dark:bg-emerald-400' : 'w-2 h-2 bg-slate-300 dark:bg-slate-600'}`;
                    dotBtn.onclick = () => setHeroSlide(idx);
                    dots.appendChild(dotBtn);
                });
            });

            currentHeroSlide = 0;
            if (heroSlideTimer) clearInterval(heroSlideTimer);

            if (activeBanners.length > 1) {
                heroSlideTimer = setInterval(() => {
                    const activeSelector = isDesktop 
                        ? '#hero-slider-container-desktop .hero-slide' 
                        : (document.getElementById('hero-slider-container-app') && !document.getElementById('beranda-mobile-app')?.classList.contains('hidden') 
                            ? '#hero-slider-container-app .hero-slide' 
                            : '#hero-slider-container .hero-slide');
                    const slides = document.querySelectorAll(activeSelector);
                    if (slides.length > 0) {
                        currentHeroSlide = (currentHeroSlide + 1) % slides.length;
                        setHeroSlide(currentHeroSlide);
                    }
                }, 4000);
            }
        }

        function setHeroSlide(index) {
            currentHeroSlide = index;

            const containers = [
                { slides: document.querySelectorAll('#hero-slider-container .hero-slide'), dots: document.querySelectorAll('#hero-dots-container .hero-dot') },
                { slides: document.querySelectorAll('#hero-slider-container-app .hero-slide'), dots: document.querySelectorAll('#hero-dots-container-app .hero-dot') },
                { slides: document.querySelectorAll('#hero-slider-container-desktop .hero-slide'), dots: document.querySelectorAll('#hero-dots-container-desktop .hero-dot') }
            ];

            containers.forEach(({ slides, dots }) => {
                if (!slides.length) return;

                slides.forEach((slide, i) => {
                    if (i === index) {
                        slide.classList.remove('opacity-0');
                        slide.classList.add('opacity-100');
                    } else {
                        slide.classList.remove('opacity-100');
                        slide.classList.add('opacity-0');
                    }
                });

                dots.forEach((dot, i) => {
                    if (i === index) {
                        dot.className = "hero-dot w-2.5 h-2.5 rounded-full bg-brand-700 dark:bg-emerald-400 transition-all duration-300";
                    } else {
                        dot.className = "hero-dot w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600 hover:bg-slate-400 dark:hover:bg-slate-500 transition-all duration-300";
                    }
                });
            });
        }


        // ==================== FITUR PENGATURAN USER ====================
        function initThemeUI() {
            const isDark = document.documentElement.classList.contains('dark');
            const toggle = document.getElementById('dark-mode-toggle');
            const icon = document.getElementById('theme-icon');
            const text = document.getElementById('theme-status-text');

            if (toggle) toggle.checked = isDark;
            if (icon) {
                icon.className = isDark ? "fa-solid fa-moon text-indigo-400" : "fa-solid fa-sun text-amber-500";
            }
            if (text) {
                text.innerText = isDark ? "Mode Gelap (Dark)" : "Mode Terang (Light)";
            }
        }

        function toggleDarkMode(isDark) {
            const icon = document.getElementById('theme-icon');
            const text = document.getElementById('theme-status-text');
            const toggle = document.getElementById('dark-mode-toggle');

            if (toggle && toggle.checked !== isDark) {
                toggle.checked = isDark;
            }

            const themeKey = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.storage && APP_CONFIG.storage.keys)
                ? APP_CONFIG.storage.keys.theme
                : 'mubarokah_theme';

            if (isDark) {
                document.documentElement.classList.add('dark');
                if (icon) icon.className = 'fa-solid fa-moon text-amber-400';
                if (text) text.innerText = 'Mode Gelap Aktif';
                localStorage.setItem(themeKey, 'dark');
            } else {
                document.documentElement.classList.remove('dark');
                if (icon) icon.className = 'fa-solid fa-sun text-amber-500';
                if (text) text.innerText = 'Mode Terang Aktif';
                localStorage.setItem(themeKey, 'light');
            }
        }

        function openEditProfileModal() { document.getElementById('editProfileModal').classList.remove('hidden'); }
        function closeEditProfileModal() { document.getElementById('editProfileModal').classList.add('hidden'); }

        function saveProfileChanges() {
            const name = document.getElementById('edit-nama-input').value;
            const email = document.getElementById('edit-email-input').value;
            const phone = document.getElementById('edit-phone-input').value;

            if (name) document.getElementById('user-display-name').innerText = name;
            if (email) document.getElementById('user-display-email').innerHTML = `<i class="fa-regular fa-envelope mr-1"></i> ${email}`;
            if (phone) document.getElementById('user-display-phone').innerHTML = `<i class="fa-brands fa-whatsapp mr-1 text-emerald-600"></i> ${phone}`;

            document.getElementById('user-avatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=15803d&color=fff&size=128`;
            closeEditProfileModal();
            showToast("Profil berhasil diperbarui!");
        }

        function updatePrayerLocation(cityKey) {
            if (typeof ASNJadwalSholat !== 'undefined') {
                ASNJadwalSholat.changeCity(cityKey);
            } else {
                showToast(`Lokasi shalat diubah ke: ${cityKey}`);
            }
        }

        function togglePrayerNotification(enabled) {
            if (typeof ASNJadwalSholat !== 'undefined') {
                ASNJadwalSholat.toggleNotification(enabled);
            } else {
                showToast(enabled ? "Notifikasi Azan diaktifkan" : "Notifikasi Azan dinonaktifkan");
            }
        }

        function testPrayerNotificationAudio() {
            if (typeof ASNJadwalSholat !== 'undefined') {
                ASNJadwalSholat.playPrayerChime(true);
                const city = ASNJadwalSholat.getCurrentCity();
                showToast(`🔔 Uji coba azan berbunyi untuk wilayah ${city.name}!`);
            }
        }

        function stopPrayerNotificationAudio() {
            if (typeof ASNJadwalSholat !== 'undefined') {
                ASNJadwalSholat.stopPrayerAudio();
                showToast("Suara azan dihentikan");
            }
        }
        window.testPrayerNotificationAudio = testPrayerNotificationAudio;
        window.stopPrayerNotificationAudio = stopPrayerNotificationAudio;
        function openFeedbackModal() { document.getElementById('feedbackModal').classList.remove('hidden'); }
        function closeFeedbackModal() { document.getElementById('feedbackModal').classList.add('hidden'); }

        function submitFeedback() {
            const text = document.getElementById('feedback-textarea').value.trim();
            if (!text) {
                showToast("Mohon tuliskan masukan Anda terlebih dahulu!");
                return;
            }
            document.getElementById('feedback-textarea').value = "";
            closeFeedbackModal();
            showToast("Terima kasih! Masukan Anda telah terkirim.");
        }

        function toggleAuthSession() {
            const btnIcon = document.getElementById('auth-btn-icon');
            const btnText = document.getElementById('auth-btn-text');
            const authBtn = document.getElementById('auth-btn');
            const mobileHeaderAuthIcon = document.getElementById('mobile-header-auth-icon');

            if (isLoggedIn) {
                isLoggedIn = false;
                if (btnIcon) btnIcon.className = "fa-solid fa-right-to-bracket";
                if (btnText) btnText.innerText = "Masuk ke Akun (Log In)";
                if (authBtn) authBtn.className = "w-full bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold py-3.5 px-6 rounded-2xl border border-brand-100 transition flex items-center justify-center space-x-2";
                if (mobileHeaderAuthIcon) mobileHeaderAuthIcon.className = "fa-solid fa-right-to-bracket";
                showToast("Anda telah keluar dari akun.");
            } else {
                isLoggedIn = true;
                if (btnIcon) btnIcon.className = "fa-solid fa-right-from-bracket";
                if (btnText) btnText.innerText = "Keluar dari Akun (Log Out)";
                if (authBtn) authBtn.className = "w-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-3.5 px-6 rounded-2xl border border-rose-100 transition flex items-center justify-center space-x-2";
                if (mobileHeaderAuthIcon) mobileHeaderAuthIcon.className = "fa-solid fa-right-from-bracket";
                showToast("Berhasil masuk ke akun!");
            }
        }

        // ==================== WIDGET SHALAT & COUNTDOWN ====================
        const prayerTimes = [
            { name: "Subuh", time: "04:32" },
            { name: "Dzuhur", time: "11:51" },
            { name: "Ashar", time: "15:12" },
            { name: "Maghrib", time: "17:48" },
            { name: "Isya", time: "18:58" }
        ];

        function initHomePrayerWidget() {
            const now = new Date();

            let activeTimes = prayerTimes;
            let tzLabel = "WIB";

            if (typeof ASNJadwalSholat !== 'undefined' && typeof ASNJadwalSholat.calculateDay === 'function') {
                const curCity = ASNJadwalSholat.getCurrentCity();
                if (curCity) {
                    const cleanCityName = (curCity.name || '').replace(/\s*\(Default\)/gi, '');
                    const locText = `${cleanCityName}${curCity.province ? ', ' + curCity.province : ''}`;
                    ['home-prayer-location', 'home-prayer-location-desktop'].forEach(id => {
                        const el = document.getElementById(id);
                        if (el) el.innerText = locText;
                    });
                }
                const calc = ASNJadwalSholat.calculateDay(now, curCity);
                if (calc && calc.times) {
                    activeTimes = [
                        { name: "Subuh", time: calc.times.subuh },
                        { name: "Dhuha", time: calc.times.dhuha },
                        { name: "Zuhur", time: calc.times.zuhur },
                        { name: "Ashar", time: calc.times.ashar },
                        { name: "Maghrib", time: calc.times.maghrib },
                        { name: "Isya", time: calc.times.isya }
                    ];
                    tzLabel = calc.tzName || "WIB";
                }
            }

            const nowInSeconds = (now.getHours() * 3600) + (now.getMinutes() * 60) + now.getSeconds();

            let nextPrayer = activeTimes[0];
            let targetSeconds = 0;

            for (let i = 0; i < activeTimes.length; i++) {
                const [h, m] = activeTimes[i].time.split(':').map(Number);
                const pSeconds = (h * 3600) + (m * 60);
                if (pSeconds > nowInSeconds) {
                    nextPrayer = activeTimes[i];
                    targetSeconds = pSeconds;
                    break;
                }
            }

            if (targetSeconds === 0) {
                const [h, m] = activeTimes[0].time.split(':').map(Number);
                targetSeconds = (24 * 3600) + (h * 3600) + (m * 60);
            }

            const diffSeconds = targetSeconds - nowInSeconds;
            const hoursLeft = Math.floor(diffSeconds / 3600);
            const minsLeft = Math.floor((diffSeconds % 3600) / 60);
            const secsLeft = diffSeconds % 60;
            const formattedCountdown = `${String(hoursLeft).padStart(2, '0')}:${String(minsLeft).padStart(2, '0')}:${String(secsLeft).padStart(2, '0')}`;

            const prayerHtml = `${nextPrayer.name} <span class="text-amber-300 font-normal ml-1">${nextPrayer.time} ${tzLabel}</span>`;

            ['home-next-prayer-name', 'home-next-prayer-name-desktop'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerHTML = prayerHtml;
            });

            ['home-prayer-countdown', 'home-prayer-countdown-desktop'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerText = formattedCountdown;
            });

            // Update Hari, Tanggal Masehi, dan Tanggal Hijriyah
            if (typeof namaHariIndo !== 'undefined' && typeof namaBulanIndo !== 'undefined' && typeof getPasaranJawa !== 'undefined') {
                const hari = namaHariIndo[now.getDay()];
                const pasaran = getPasaranJawa(now);
                const tgl = now.getDate();
                const bln = namaBulanIndo[now.getMonth()];
                const thn = now.getFullYear();

                // 2. Hari (Baris 2 Kiri)
                ['home-current-day', 'home-current-day-desktop'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.innerText = `${hari} ${pasaran}`;
                });

                // 5. Tanggal Masehi (Baris 3 Kiri)
                ['home-date-masehi', 'home-date-masehi-desktop'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) {
                        const valEl = el.querySelector('.home-date-masehi-val');
                        if (valEl) valEl.innerText = `${tgl} ${bln} ${thn}`;
                        else el.innerText = `${tgl} ${bln} ${thn}`;
                    }
                });

                // 6. Tanggal Hijriyah (Baris 3 Kanan)
                let hijriFormatted = "";
                if (typeof getHijriDate === 'function') {
                    const h = getHijriDate(now);
                    if (h && h.formatted) hijriFormatted = h.formatted;
                }
                if (hijriFormatted) {
                    ['home-date-hijri', 'home-date-hijri-desktop'].forEach(id => {
                        const el = document.getElementById(id);
                        if (el) {
                            const valEl = el.querySelector('.home-date-hijri-val');
                            if (valEl) valEl.innerText = hijriFormatted;
                            else el.innerText = hijriFormatted;
                        }
                    });
                }

                // Fallback untuk home-current-date
                ['home-current-date', 'home-current-date-desktop'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.innerText = `${hari} ${pasaran}, ${tgl} ${bln} ${thn}`;
                });
            }
        }

        setInterval(initHomePrayerWidget, 1000);
        initHomePrayerWidget();

        // ==================== SUB-TABS & FILTERS ====================
        function toggleJadwalSubPage(subTab) {
            document.querySelectorAll('.jadwal-sub-container').forEach(el => el.classList.add('hidden'));
            document.querySelectorAll('.jadwal-sub-btn').forEach(btn => {
                btn.className = "jadwal-sub-btn flex-1 text-center py-2 text-[11px] md:text-xs font-bold rounded-xl text-slate-500 dark:text-slate-400 hover:text-brand-900 dark:hover:text-emerald-300 transition";
            });

            const targetContainer = document.getElementById(`jadwal-container-${subTab}`);
            if (targetContainer) targetContainer.classList.remove('hidden');

            const activeBtn = document.getElementById(`jadwal-sub-${subTab}`);
            if (activeBtn) activeBtn.className = "jadwal-sub-btn flex-1 text-center py-2 text-[11px] md:text-xs font-bold rounded-xl bg-white dark:bg-[#253447] text-brand-900 dark:text-emerald-300 shadow-sm dark:shadow-none transition";
        }

        let currentGaleriFilter = "all";

        function renderGaleriList() {
            const gridContainer = document.getElementById('galeri-grid');
            const filterContainer = document.getElementById('galeri-filter-container');

            if (!gridContainer || !filterContainer) return;

            const activeGaleri = mockGaleriData.filter(g => g.status === "Aktif");

            if (activeGaleri.length === 0) {
                filterContainer.innerHTML = '';
                gridContainer.innerHTML = `<div class="col-span-full text-center py-10 text-slate-400 dark:text-slate-500 text-xs bg-slate-50 dark:bg-[#1c2836] rounded-2xl">Belum ada foto galeri.</div>`;
                return;
            }

            // Generate filter buttons dynamically
            const categories = new Set(activeGaleri.map(g => g.kategori).filter(Boolean));
            let filterHtml = `
                <button onclick="filterGaleri('all')" id="btn-galeri-all" class="btn-filter-galeri px-4 py-2 rounded-2xl text-xs font-bold ${currentGaleriFilter === 'all' ? 'bg-brand-700 text-white shadow-sm' : 'bg-slate-100 dark:bg-[#1c2836] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#253447]'} shrink-0 transition">Semua</button>
            `;

            categories.forEach(cat => {
                const safeCat = cat.replace(/\s+/g, '-').toLowerCase();
                const isActive = currentGaleriFilter === safeCat;
                filterHtml += `
                    <button onclick="filterGaleri('${safeCat}')" id="btn-galeri-${safeCat}" class="btn-filter-galeri px-4 py-2 rounded-2xl text-xs font-bold ${isActive ? 'bg-brand-700 text-white shadow-sm' : 'bg-slate-100 dark:bg-[#1c2836] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#253447]'} shrink-0 transition" data-category="${cat}">${cat}</button>
                `;
            });
            filterContainer.innerHTML = filterHtml;

            // Generate grid
            gridContainer.innerHTML = "";
            let itemsFound = 0;

            activeGaleri.forEach(galeri => {
                const safeCat = (galeri.kategori || "").replace(/\s+/g, '-').toLowerCase();

                if (currentGaleriFilter !== 'all' && currentGaleriFilter !== safeCat) return;

                itemsFound++;

                const bgColors = ["bg-amber-500", "bg-purple-600", "bg-blue-600", "bg-rose-500", "bg-emerald-600"];
                const tagColor = bgColors[Math.abs(galeri.kategori.length) % bgColors.length];

                const card = document.createElement('div');
                card.className = "galeri-item relative aspect-video rounded-2xl overflow-hidden shadow-sm hover:shadow-md group border border-slate-100 dark:border-[#253447] bg-slate-100 dark:bg-[#1c2836] cursor-pointer transition";
                card.onclick = () => openGaleriLightbox(galeri);
                card.innerHTML = `
                    <img src="${escapeHtml(galeri.gambar)}" alt="${escapeHtml(galeri.judul)}" class="w-full h-full object-contain group-hover:scale-105 transition duration-500">
                    <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90 md:opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                        <span class="${tagColor} ${tagColor === 'bg-amber-500' ? 'text-brand-dark' : 'text-white'} text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase self-start mb-1 shadow-sm">${escapeHtml(galeri.kategori)}</span>
                        <h4 class="text-xs font-bold text-white leading-snug">${escapeHtml(galeri.judul)}</h4>
                        <p class="text-[10px] text-emerald-200 mt-0.5"><i class="fa-solid fa-tag mr-1"></i>${escapeHtml(galeri.keterangan || '-')}</p>
                    </div>
                `;
                gridContainer.appendChild(card);
            });

            if (itemsFound === 0) {
                gridContainer.innerHTML = `<div class="col-span-full text-center py-10 text-slate-400 dark:text-slate-500 text-xs bg-slate-50 dark:bg-[#1c2836] rounded-2xl">Tidak ada foto untuk kategori ini.</div>`;
            }
        }

        function filterGaleri(category) {
            currentGaleriFilter = category;
            renderGaleriList();
        }

        function openGaleriLightbox(galeri) {
            if (!galeri) return;
            const modal = document.getElementById('modal-galeri-lightbox');
            const img = document.getElementById('lightbox-galeri-img');
            const title = document.getElementById('lightbox-galeri-title');
            const desc = document.getElementById('lightbox-galeri-desc');
            const badge = document.getElementById('lightbox-galeri-badge');
            const date = document.getElementById('lightbox-galeri-date');

            if (!modal || !img) return;

            img.src = galeri.gambar || '';
            img.alt = galeri.judul || 'Foto Galeri';
            if (title) title.innerText = galeri.judul || 'Dokumentasi Pesantren';
            if (desc) desc.innerText = galeri.keterangan || '-';
            if (badge) badge.innerText = galeri.kategori || 'Kegiatan';
            if (date) {
                if (galeri.timestamp) {
                    try {
                        const d = new Date(galeri.timestamp);
                        date.innerText = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                    } catch (e) {
                        date.innerText = '';
                    }
                } else {
                    date.innerText = '';
                }
            }

            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }

        function closeGaleriLightbox() {
            const modal = document.getElementById('modal-galeri-lightbox');
            if (modal) modal.classList.add('hidden');
            document.body.style.overflow = '';
        }

        window.openGaleriLightbox = openGaleriLightbox;
        window.closeGaleriLightbox = closeGaleriLightbox;

        // ==================== PUSAT NOTIFIKASI & POP-UP BERANDA ====================
        function escapeHtml(str) {
            if (!str) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }

        let notifikasiList = [];
        let activeNotifFilter = 'all';
        let currentDetailNotifId = null;

        const NOTIF_READ_IDS_KEY = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.storage && APP_CONFIG.storage.keys && APP_CONFIG.storage.keys.readNotifIds)
            ? APP_CONFIG.storage.keys.readNotifIds
            : 'mubarokah_read_notif_ids';
        const NOTIF_CACHE_KEY = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.storage && APP_CONFIG.storage.keys && APP_CONFIG.storage.keys.cachedNotifikasi)
            ? APP_CONFIG.storage.keys.cachedNotifikasi
            : 'mubarokah_cached_notifikasi';

        function toggleNotifRead(event, id) {
            if (event) {
                event.stopPropagation();
            }
            if (!id) return;
            try {
                let ids = getReadNotifIds();
                const index = ids.indexOf(id);
                if (index > -1) {
                    ids.splice(index, 1);
                    if (typeof showToast === 'function') {
                        showToast('Pengumuman ditandai belum dibaca.');
                    }
                } else {
                    ids.push(id);
                    if (typeof showToast === 'function') {
                        showToast('✅ Pengumuman telah diceklis / dibaca.');
                    }
                }
                localStorage.setItem(NOTIF_READ_IDS_KEY, JSON.stringify(ids));
                updateNotifBadge();
                renderNotifikasiList();
            } catch (e) {
                console.warn('toggleNotifRead error:', e);
            }
        }
        window.toggleNotifRead = toggleNotifRead;

        function getReadNotifIds() {
            try {
                const stored = localStorage.getItem(NOTIF_READ_IDS_KEY);
                return stored ? JSON.parse(stored) : [];
            } catch (e) {
                return [];
            }
        }

        function saveReadNotifId(id) {
            if (!id) return;
            try {
                const ids = getReadNotifIds();
                if (!ids.includes(id)) {
                    ids.push(id);
                    localStorage.setItem(NOTIF_READ_IDS_KEY, JSON.stringify(ids));
                }
                updateNotifBadge();
            } catch (e) {}
        }

        function updateNotifBadge() {
            try {
                const readIds = getReadNotifIds();
                const activeNotifs = notifikasiList.filter(n => (n.status || 'Aktif') === 'Aktif');
                const unreadCount = activeNotifs.filter(n => !readIds.includes(n.id)).length;

                const mobileBadge = document.getElementById('mobile-notif-badge');
                const deskBadge = document.getElementById('desk-notif-badge');
                const pillBadge = document.getElementById('notif-unread-pill');

                [mobileBadge, deskBadge].forEach(badge => {
                    if (badge) {
                        if (unreadCount > 0) {
                            badge.innerText = unreadCount > 9 ? '9+' : unreadCount;
                            badge.classList.remove('hidden');
                        } else {
                            badge.classList.add('hidden');
                        }
                    }
                });

                if (pillBadge) {
                    if (unreadCount > 0) {
                        pillBadge.innerText = unreadCount;
                        pillBadge.classList.remove('hidden');
                    } else {
                        pillBadge.classList.add('hidden');
                    }
                }
            } catch (e) {
                console.warn('updateNotifBadge error:', e);
            }
        }

        async function loadNotifikasi() {
            // 1. Render immediate cached data (Stale-While-Revalidate)
            const cached = localStorage.getItem(NOTIF_CACHE_KEY);
            if (cached) {
                try {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        const cleanCached = parsed.filter(n => n && n.id && !String(n.id).startsWith('NOTIF_INIT'));
                        if (cleanCached.length > 0) {
                            notifikasiList = cleanCached;
                        }
                    }
                } catch (e) {}
            }
            renderNotifikasiList();
            updateNotifBadge();
            if (notifikasiList.length > 0) {
                checkHomePosterPopup();
            }

            if (typeof isApiConfigured === 'function' && !isApiConfigured()) {
                return;
            }

            // 2. Fetch fresh data from server in background
            try {
                let response = null;
                if (typeof apiGet === 'function') {
                    response = await apiGet('getNotifikasi');
                } else if (typeof API_URL !== 'undefined') {
                    const res = await fetch(`${API_URL}?action=getNotifikasi`);
                    response = await res.json();
                }

                if (response && response.status === 'success' && Array.isArray(response.data)) {
                    notifikasiList = response.data.filter(n => n && n.id && !String(n.id).startsWith('NOTIF_INIT'));
                    try {
                        localStorage.setItem(NOTIF_CACHE_KEY, JSON.stringify(notifikasiList));
                    } catch (e) {}
                    renderNotifikasiList();
                    updateNotifBadge();
                    checkHomePosterPopup();
                }
            } catch (err) {
                console.warn('Gagal memuat notifikasi dari server:', err);
            }
        }

        function setNotifFilter(filter) {
            activeNotifFilter = filter;
            document.querySelectorAll('.notif-chip').forEach(btn => {
                btn.classList.remove('bg-brand-900', 'text-white', 'shadow-sm');
                btn.classList.add('bg-white', 'dark:bg-[#15202d]', 'text-slate-600', 'dark:text-slate-300');
            });

            const activeBtn = document.getElementById(`notif-filter-${filter}`);
            if (activeBtn) {
                activeBtn.classList.remove('bg-white', 'dark:bg-[#15202d]', 'text-slate-600', 'dark:text-slate-300');
                activeBtn.classList.add('bg-brand-900', 'text-white', 'shadow-sm');
            }

            renderNotifikasiList();
        }

        function renderNotifikasiList() {
            const container = document.getElementById('notifikasi-list-container');
            const emptyState = document.getElementById('notifikasi-empty-state');
            if (!container) return;

            const readIds = getReadNotifIds();
            let filtered = notifikasiList.filter(n => (n.status || 'Aktif') === 'Aktif');

            if (activeNotifFilter === 'unread') {
                filtered = filtered.filter(n => !readIds.includes(n.id));
            } else if (activeNotifFilter !== 'all') {
                filtered = filtered.filter(n => (n.kategori || '').toLowerCase() === activeNotifFilter.toLowerCase());
            }

            if (filtered.length === 0) {
                container.innerHTML = '';
                if (emptyState) emptyState.classList.remove('hidden');
                return;
            }

            if (emptyState) emptyState.classList.add('hidden');

            container.innerHTML = filtered.map(item => {
                const isRead = readIds.includes(item.id);
                const unreadDot = !isRead 
                    ? `<span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" title="Belum dibaca"></span>`
                    : '';
                const imgThumb = item.gambar 
                    ? `<div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0 border border-slate-100 dark:border-[#253447] bg-slate-100 dark:bg-slate-900">
                         <img src="${escapeHtml(item.gambar)}" alt="${escapeHtml(item.judul)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" loading="lazy" onerror="this.parentElement.style.display='none'">
                       </div>`
                    : '';

                let badgeBg = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
                if (item.kategori === 'Pengumuman') badgeBg = 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
                if (item.kategori === 'Pembayaran') badgeBg = 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
                if (item.kategori === 'Kegiatan') badgeBg = 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';

                return `
                    <div onclick="openNotifikasiDetail('${escapeHtml(item.id)}')"
                        class="group bg-white dark:bg-[#15202d] p-4 sm:p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-[#253447] hover:border-emerald-300 dark:hover:border-emerald-500/50 transition duration-200 cursor-pointer flex flex-col gap-3 relative overflow-hidden ${!isRead ? 'ring-1 ring-emerald-500/20 bg-emerald-50/10 dark:bg-emerald-950/10' : ''}">
                        <div class="flex items-start gap-3.5 sm:gap-4">
                            ${imgThumb}
                            <div class="flex-1 min-w-0 space-y-1">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="flex items-center space-x-2">
                                        <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${badgeBg}">
                                            ${escapeHtml(item.kategori || 'Pengumuman')}
                                        </span>
                                        ${item.is_popup ? `<span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"><i class="fa-solid fa-star text-[8px] mr-1"></i>Popup Beranda</span>` : ''}
                                    </div>
                                    <div class="flex items-center space-x-1.5 text-[11px] text-slate-400">
                                        <span>${escapeHtml(item.tanggal || '')}</span>
                                        ${unreadDot}
                                    </div>
                                </div>
                                <h3 class="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition leading-snug">
                                    ${escapeHtml(item.judul)}
                                </h3>
                                <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                    ${escapeHtml(item.ringkasan || item.isi)}
                                </p>
                            </div>
                        </div>

                        <!-- Action Bar: Ceklis & Buka Detail -->
                        <div class="pt-2 border-t border-slate-100 dark:border-[#253447] flex items-center justify-between gap-2">
                            <button type="button" onclick="toggleNotifRead(event, '${escapeHtml(item.id)}')"
                                class="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition active:scale-95 ${isRead ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' : 'bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 dark:bg-[#1c2836] dark:hover:bg-emerald-950/40 dark:text-slate-300 border border-slate-200 dark:border-[#253447]'}"
                                title="${isRead ? 'Klik untuk tandai belum dibaca' : 'Ceklis bahwa pengumuman telah dibaca'}">
                                <i class="fa-solid ${isRead ? 'fa-circle-check text-emerald-600 dark:text-emerald-400 text-xs' : 'fa-circle text-slate-300 dark:text-slate-500 text-xs'}"></i>
                                <span>${isRead ? 'Sudah Dibaca' : 'Ceklis Telah Dibaca'}</span>
                            </button>
                            <div class="flex items-center text-[11px] font-bold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition duration-200">
                                <span>Baca Warta Lengkap</span>
                                <i class="fa-solid fa-arrow-right text-[9px] ml-1"></i>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function openNotifikasiDetail(id) {
            const notif = notifikasiList.find(n => String(n.id) === String(id));
            if (!notif) return;

            currentDetailNotifId = notif.id;
            saveReadNotifId(notif.id);

            const modal = document.getElementById('notifikasiDetailModal');
            const content = document.getElementById('notifikasiDetailContent');
            const titleEl = document.getElementById('notif-detail-title');
            const bodyEl = document.getElementById('notif-detail-body');
            const dateEl = document.getElementById('notif-detail-date');
            const badgeEl = document.getElementById('notif-detail-badge');
            const imgWrapper = document.getElementById('notif-detail-img-wrapper');
            const imgEl = document.getElementById('notif-detail-img');

            if (titleEl) titleEl.innerText = notif.judul;
            if (bodyEl) bodyEl.innerText = notif.isi || notif.ringkasan || '';
            if (dateEl) dateEl.innerText = notif.tanggal || '';
            if (badgeEl) badgeEl.innerText = notif.kategori || 'Pengumuman';

            if (imgWrapper && imgEl) {
                if (notif.gambar) {
                    imgEl.src = notif.gambar;
                    imgWrapper.classList.remove('hidden');
                } else {
                    imgWrapper.classList.add('hidden');
                }
            }

            if (modal && content) {
                modal.classList.remove('hidden');
                setTimeout(() => {
                    content.classList.remove('scale-95', 'opacity-0');
                    content.classList.add('scale-100', 'opacity-100');
                }, 20);
            }
        }

        function closeNotifikasiDetail() {
            const modal = document.getElementById('notifikasiDetailModal');
            const content = document.getElementById('notifikasiDetailContent');
            if (modal && content) {
                content.classList.remove('scale-100', 'opacity-100');
                content.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    modal.classList.add('hidden');
                    currentDetailNotifId = null;
                }, 250);
            }
        }

        function shareNotifToWA(id) {
            const notifId = id || currentDetailNotifId;
            const notif = notifikasiList.find(n => String(n.id) === String(notifId));
            if (!notif) {
                if (typeof showToast === 'function') showToast('Warta tidak ditemukan.');
                return;
            }

            const shareUrl = `/notifikasi?id=${encodeURIComponent(notif.id)}`;
            const text = `*${notif.judul}*\n\n${notif.ringkasan || (notif.isi ? notif.isi.substring(0, 160) : '')}\n\n_Baca warta resmi selengkapnya di:_ \n${shareUrl}`;
            const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
            window.open(waUrl, '_blank');
        }

        function markAllNotifAsRead() {
            const allIds = notifikasiList.map(n => n.id);
            try {
                localStorage.setItem(NOTIF_READ_IDS_KEY, JSON.stringify(allIds));
            } catch (e) {}
            updateNotifBadge();
            renderNotifikasiList();
            if (typeof showToast === 'function') {
                showToast('Semua notifikasi telah ditandai dibaca.');
            }
        }

        // ==================== POPUP POSTER BERANDA ====================
        let homePosterTimer = null;

        function checkHomePosterPopup(force = false) {
            try {
                // Pastikan berada di tab Beranda (jika tab lain sedang aktif, jangan munculkan)
                const berandaTab = document.getElementById('page-beranda');
                if (berandaTab && berandaTab.classList.contains('hidden') && !force) {
                    return;
                }

                // Cari notifikasi aktif dengan flag is_popup === true
                const popupNotif = notifikasiList.find(n => 
                    (n.status || 'Aktif') === 'Aktif' && 
                    (n.is_popup === true || n.is_popup === 1 || String(n.is_popup) === '1' || String(n.is_popup).toLowerCase() === 'true') &&
                    n.gambar && String(n.gambar).trim() !== ''
                );
                if (!popupNotif) return;

                // Hanya sembunyikan jika user telah MENGEKLIS bahwa pengumuman telah dibaca di halaman Notifikasi
                const readIds = getReadNotifIds();
                if (!force && readIds.includes(popupNotif.id)) {
                    return;
                }

                const modal = document.getElementById('homePosterModal');
                const content = document.getElementById('homePosterContent');
                const imgEl = document.getElementById('home-poster-img');
                const titleEl = document.getElementById('home-poster-title');
                const summaryEl = document.getElementById('home-poster-summary');
                const badgeEl = document.getElementById('home-poster-badge');

                if (titleEl) titleEl.innerText = popupNotif.judul;
                if (summaryEl) summaryEl.innerText = popupNotif.ringkasan || (popupNotif.isi ? popupNotif.isi.substring(0, 150) : '');
                if (badgeEl) badgeEl.innerText = popupNotif.kategori || 'Warta Terkini';
                if (imgEl && popupNotif.gambar) {
                    imgEl.src = popupNotif.gambar;
                }

                if (modal && content) {
                    modal.dataset.notifId = popupNotif.id;

                    // Batalkan timer lama jika ada
                    if (homePosterTimer) clearTimeout(homePosterTimer);

                    // Deteksi apakah Mobile Splash Screen sedang aktif
                    const splash = document.getElementById('mobile-splash-screen');
                    const isSplashActive = splash && window.getComputedStyle(splash).display !== 'none' && !splash.classList.contains('opacity-0');
                    
                    // Jika splash masih aktif di mobile, tunggu hingga splash selesai memudar (2200ms)
                    const displayDelay = isSplashActive ? 2200 : 350;

                    homePosterTimer = setTimeout(() => {
                        // Pastikan masih di tab Beranda saat timeout selesai
                        const curBeranda = document.getElementById('page-beranda');
                        if (curBeranda && curBeranda.classList.contains('hidden') && !force) return;

                        modal.classList.remove('hidden');
                        setTimeout(() => {
                            content.classList.remove('scale-95', 'opacity-0');
                            content.classList.add('scale-100', 'opacity-100');
                        }, 50);
                    }, displayDelay);
                }
            } catch (e) {
                console.warn('checkHomePosterPopup error:', e);
            }
        }

        function closeHomePoster() {
            const modal = document.getElementById('homePosterModal');
            const content = document.getElementById('homePosterContent');
            if (modal && content) {
                content.classList.remove('scale-100', 'opacity-100');
                content.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    modal.classList.add('hidden');
                }, 250);
            }
        }

        function openNotifFromPoster(id) {
            const modal = document.getElementById('homePosterModal');
            const notifId = id || (modal ? modal.dataset.notifId : null);
            closeHomePoster(false); // Jangan blokir permanen sesi jika user hanya ingin membaca warta

            switchTab('notifikasi');
            if (typeof setNotifFilter === 'function') {
                setNotifFilter('Pengumuman');
            }

            if (notifId) {
                setTimeout(() => {
                    openNotifikasiDetail(notifId);
                }, 300);
            }
        }

        window.checkHomePosterPopup = checkHomePosterPopup;
        window.closeHomePoster = closeHomePoster;
        window.openNotifFromPoster = openNotifFromPoster;

        // ==================== HERO BANNER SHOWCASE SYNC (DESKTOP & RESPONSIVE) ====================
        let currentHeroPhotoIdx = 0;
        let heroPhotoAutoTimer = null;
        let currentHeroBanners = [];

        function syncHeroBannerShowcase(banners) {
            const thumbContainer = document.getElementById('hero-thumbnails-container');
            const cardContainer = document.getElementById('hero-card-main-container');

            let activeList = [];
            if (Array.isArray(banners) && banners.length > 0) {
                activeList = banners.filter(b => b.status === "Aktif");
            } else if (Array.isArray(mockBannerData) && mockBannerData.length > 0) {
                activeList = mockBannerData.filter(b => b.status === "Aktif");
            }

            if (activeList.length === 0) return;

            // Urutkan secara presisi sesuai nomor urutan di database Google Sheet (1, 2, 3...)
            activeList.sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));

            // Ambil 5 banner sesuai data tabel Banner yang telah diupload (Urutan 1 sampai 5)
            currentHeroBanners = activeList.slice(0, 5);
            if (currentHeroBanners.length === 0) return;

            if (thumbContainer) {
                thumbContainer.innerHTML = '';
                const defaultFallbackHero = 'https://res.cloudinary.com/wnfvwyak/image/upload/v1790920911/byr3zh2wjn2i69gh9pae.jpg';
                currentHeroBanners.forEach((b, i) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.id = 'hero-thumb-' + i;
                    btn.setAttribute('aria-label', b.nama || `Pilih slide ${i+1}`);
                    btn.title = b.nama || `Banner ${i+1}`;
                    btn.className = (i === 0) 
                        ? 'relative w-[62px] sm:w-[72px] md:w-[78px] lg:w-[82px] aspect-[16/10] rounded-lg sm:rounded-xl overflow-hidden cursor-pointer transition-all duration-300 ring-2 ring-white ring-offset-2 ring-offset-[#022c22] scale-105 shadow-md opacity-100 flex-shrink-0'
                        : 'relative w-[62px] sm:w-[72px] md:w-[78px] lg:w-[82px] aspect-[16/10] rounded-lg sm:rounded-xl overflow-hidden cursor-pointer transition-all duration-300 opacity-55 hover:opacity-90 border border-white/30 flex-shrink-0';
                    btn.onclick = () => {
                        setHeroPhoto(i);
                        startHeroPhotoAutoTimer();
                    };
                    const thumbImg = document.createElement('img');
                    thumbImg.referrerPolicy = 'no-referrer';
                    thumbImg.src = optimizeImageUrl(b.gambar, 200);
                    thumbImg.alt = escapeHtml(b.nama || 'Thumbnail');
                    thumbImg.className = 'w-full h-full object-cover';
                    thumbImg.onerror = () => {
                        if (b.gambar && thumbImg.src !== b.gambar) {
                            thumbImg.src = b.gambar;
                        } else {
                            thumbImg.src = defaultFallbackHero;
                        }
                    };
                    btn.appendChild(thumbImg);
                    thumbContainer.appendChild(btn);
                });
            }

            if (cardContainer && !cardContainer.dataset.hoverBound) {
                cardContainer.dataset.hoverBound = 'true';
                cardContainer.addEventListener('mouseenter', () => {
                    if (heroPhotoAutoTimer) clearInterval(heroPhotoAutoTimer);
                });
                cardContainer.addEventListener('mouseleave', () => {
                    startHeroPhotoAutoTimer();
                });
            }

            if (thumbContainer && !thumbContainer.dataset.hoverBound) {
                thumbContainer.dataset.hoverBound = 'true';
                thumbContainer.addEventListener('mouseenter', () => {
                    if (heroPhotoAutoTimer) clearInterval(heroPhotoAutoTimer);
                });
                thumbContainer.addEventListener('mouseleave', () => {
                    startHeroPhotoAutoTimer();
                });
            }

            setHeroPhoto(0);
            startHeroPhotoAutoTimer();
        }

        function startHeroPhotoAutoTimer() {
            if (heroPhotoAutoTimer) clearInterval(heroPhotoAutoTimer);
            if (currentHeroBanners && currentHeroBanners.length > 1) {
                heroPhotoAutoTimer = setInterval(() => {
                    const nextIdx = (currentHeroPhotoIdx + 1) % currentHeroBanners.length;
                    setHeroPhoto(nextIdx);
                }, 4500);
            }
        }

        function prevHeroPhoto() {
            if (!currentHeroBanners || currentHeroBanners.length === 0) return;
            const prevIdx = (currentHeroPhotoIdx - 1 + currentHeroBanners.length) % currentHeroBanners.length;
            setHeroPhoto(prevIdx);
            startHeroPhotoAutoTimer();
        }

        function nextHeroPhoto() {
            if (!currentHeroBanners || currentHeroBanners.length === 0) return;
            const nextIdx = (currentHeroPhotoIdx + 1) % currentHeroBanners.length;
            setHeroPhoto(nextIdx);
            startHeroPhotoAutoTimer();
        }

        function setHeroPhoto(idx, customSrc, customBadge) {
            if (!currentHeroBanners || currentHeroBanners.length === 0) return;
            if (idx < 0 || idx >= currentHeroBanners.length) idx = 0;
            currentHeroPhotoIdx = idx;
            const banner = currentHeroBanners[idx];
            if (!banner) return;

            const imgSrc = customSrc || banner.gambar;
            const badgeText = customBadge || banner.nama || 'Kegiatan Pesantren';

            const img = document.getElementById('hero-main-photo-preview');
            const badgeEl = document.getElementById('hero-photo-badge');
            const subbadgeEl = document.getElementById('hero-photo-subbadge');
            const cardContainer = document.getElementById('hero-card-main-container');
            const bgPreview = document.getElementById('hero-bg-preview');

            if (img) {
                img.style.opacity = '0.35';
                img.style.transform = 'scale(1.03)';
                img.referrerPolicy = 'no-referrer';
                img.onerror = () => {
                    if (img.src !== banner.gambar) {
                        img.src = banner.gambar;
                    } else {
                        img.src = 'https://res.cloudinary.com/wnfvwyak/image/upload/v1790920911/byr3zh2wjn2i69gh9pae.jpg';
                    }
                };
                setTimeout(() => {
                    img.src = optimizeImageUrl(imgSrc, 900);
                    img.alt = banner.nama || 'Foto Banner Pesantren';
                    img.style.opacity = '1';
                    img.style.transform = 'scale(1)';
                }, 160);
            }

            if (bgPreview && customSrc) {
                bgPreview.src = optimizeImageUrl(customSrc, 1200);
            }

            if (badgeEl) {
                badgeEl.textContent = badgeText;
            }
            if (subbadgeEl) {
                const labelMap = { ppdb: 'PPDB Online', kabar: 'Berita', 'program-pilihan': 'Kurikulum', profil: 'Profil Ma\'had', galeri: 'Dokumentasi', alumni: 'Alumni', beranda: 'Beranda', 'jadwal-kegiatan': 'Jadwal', 'unit-kegiatan': 'Unit' };
                const label = banner.tipeAksi === 'tab' ? (labelMap[banner.targetAksi] || banner.targetAksi) : (banner.tipeAksi === 'url' ? 'Tautan Resmi' : 'PPTQ Roudlotul Mubarokah');
                subbadgeEl.textContent = label || 'PPTQ Roudlotul Mubarokah';
            }

            if (cardContainer) {
                cardContainer.onclick = function() {
                    if (banner.tipeAksi === 'tab' && banner.targetAksi) {
                        switchTab(banner.targetAksi);
                    } else if (banner.tipeAksi === 'url' && banner.targetAksi) {
                        window.open(banner.targetAksi, '_blank');
                    }
                };
            }

            currentHeroBanners.forEach((_, i) => {
                const btn = document.getElementById('hero-thumb-' + i);
                if (btn) {
                    if (i === idx) {
                        btn.className = 'relative w-[62px] sm:w-[72px] md:w-[78px] lg:w-[82px] aspect-[16/10] rounded-lg sm:rounded-xl overflow-hidden cursor-pointer transition-all duration-300 ring-2 ring-white ring-offset-2 ring-offset-[#022c22] scale-105 shadow-md opacity-100 flex-shrink-0';
                        btn.style.cssText = '';
                    } else {
                        btn.className = 'relative w-[62px] sm:w-[72px] md:w-[78px] lg:w-[82px] aspect-[16/10] rounded-lg sm:rounded-xl overflow-hidden cursor-pointer transition-all duration-300 opacity-55 hover:opacity-90 border border-white/30 flex-shrink-0';
                        btn.style.cssText = '';
                    }
                }
            });
        }

        window.setHeroPhoto = setHeroPhoto;
        window.prevHeroPhoto = prevHeroPhoto;
        window.nextHeroPhoto = nextHeroPhoto;
        window.syncHeroBannerShowcase = syncHeroBannerShowcase;

        // Interactive Profil Photo Slider (Ar-Rawdhah Style)
        const profilPhotos = [
            "https://res.cloudinary.com/wnfvwyak/image/upload/v1790918867/cxzwtkmktykpr69bfgod.jpg",
            "https://res.cloudinary.com/wnfvwyak/image/upload/v1790920911/byr3zh2wjn2i69gh9pae.jpg",
            "https://res.cloudinary.com/wnfvwyak/image/upload/v1790918503/rqytgghfzti7rflurav6.jpg"
        ];
        let currentProfilPhotoIdx = 0;

        function setProfilPhoto(idx) {
            if (idx < 0 || idx >= profilPhotos.length) idx = 0;
            currentProfilPhotoIdx = idx;
            const imgEl = document.getElementById('profil-slide-img');
            const counterEl = document.getElementById('profil-counter-text');
            const dotsContainer = document.getElementById('profil-dots-container');

            if (imgEl) {
                imgEl.style.opacity = '0.3';
                setTimeout(() => {
                    imgEl.src = profilPhotos[currentProfilPhotoIdx];
                    imgEl.style.opacity = '1';
                }, 150);
            }

            if (counterEl) {
                counterEl.textContent = `${currentProfilPhotoIdx + 1} / ${profilPhotos.length}`;
            }

            if (dotsContainer) {
                const buttons = dotsContainer.querySelectorAll('button');
                buttons.forEach((btn, i) => {
                    if (i === currentProfilPhotoIdx) {
                        btn.className = 'h-2 rounded-full transition-all duration-300 w-6 bg-[#F47B20] shadow-sm';
                    } else {
                        btn.className = 'h-2 rounded-full transition-all duration-300 w-2 bg-white/60 hover:bg-white';
                    }
                });
            }
        }

        function prevProfilPhoto() {
            const nextIdx = (currentProfilPhotoIdx - 1 + profilPhotos.length) % profilPhotos.length;
            setProfilPhoto(nextIdx);
        }

        function nextProfilPhoto() {
            const nextIdx = (currentProfilPhotoIdx + 1) % profilPhotos.length;
            setProfilPhoto(nextIdx);
        }

        window.setProfilPhoto = setProfilPhoto;
        window.prevProfilPhoto = prevProfilPhoto;
        window.nextProfilPhoto = nextProfilPhoto;


// Sinkronisasi foto fasilitas kustom jika tersedia di localStorage
document.addEventListener('DOMContentLoaded', function () {
    try {
        var saved = JSON.parse(localStorage.getItem('mubarokah_fasilitas_photos') || '{}');
        [3, 4].forEach(function (slot) {
            if (saved[String(slot)]) {
                var pubImg = document.getElementById('fasilitas-img-' + slot);
                if (pubImg) pubImg.src = saved[String(slot)];
                var admImg = document.getElementById('admin-fasilitas-preview-' + slot);
                if (admImg) admImg.src = saved[String(slot)];
            }
        });
    } catch (e) { }
});
