/**
 * ====================================================================
 * MODUL FRONTEND: KEUANGAN, KASIR & TAGIHAN SANTRI (TAHAP 1)
 * PPTQ Roudlotul Mubarokah Kudus
 * ====================================================================
 * Fitur:
 * 1. Loket Kasir Cepat (Quick POS): Bayar SPP Bulanan & Tahunan < 10 Detik
 * 2. Kuitansi Digital & WhatsApp Gateway Bukti Bayar Otomatis
 * 3. Manajemen Tagihan Santri & Generator Tagihan Bulanan Massal
 * 4. Master Pos & Tarif Biaya Pesantren
 * 5. Dashboard Ringkasan Kas & Tunggakan dengan SWR Caching
 */

const KEUANGAN_CACHE_KEY = 'mubarokah_keuangan_dashboard_cache';
const KEUANGAN_CACHE_TTL_MS = 5 * 60 * 1000; // 5 Menit

const ASNKeuangan = {
    data: {
        summary: {
            totalPendapatanBulanIni: 0,
            totalTunggakan: 0,
            countLunas: 0,
            countBelumLunas: 0,
            persentasePelunasan: 100,
            totalSantriAktif: 0
        },
        tarifList: [],
        tagihanList: [],
        recentTransactions: [],
        students: []
    },
    filteredTagihan: [],
    filteredTransactions: [],
    cache: null,
    activeTab: 'pos', // 'pos' | 'tagihan' | 'transaksi' | 'tarif'
    pos: {
        selectedStudent: null,
        selectedTagihanIds: new Set(),
        selectedTagihanMap: {}, // tagihanId -> bayarNominal
        metodeBayar: 'TUNAI',
        nominalDiterima: 0,
        catatan: ''
    },
    lastKuitansi: null,
    _fetchPromise: null
};

/**
 * Format angka ke mata uang Rupiah
 */
function formatRupiah(num) {
    const val = Number(num) || 0;
    return 'Rp ' + val.toLocaleString('id-ID');
}
window.formatRupiah = formatRupiah;

/**
 * Helper format tanggal Indonesia
 */
function formatTglIndo(tglStr) {
    if (!tglStr) return '-';
    try {
        const d = new Date(tglStr);
        if (isNaN(d.getTime())) return tglStr;
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
        return tglStr;
    }
}
window.formatTglIndo = formatTglIndo;

/**
 * Helper nama bulan dalam Bahasa Indonesia
 */
function getNamaBulanIndo(bulanNum) {
    const bulan = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    return bulan[bulanNum - 1] || "";
}
window.getNamaBulanIndo = getNamaBulanIndo;

/**
 * Helper format periode (contoh: "2026-10" -> "Oktober 2026")
 */
function formatBulanPeriode(periode) {
    if (!periode) return '';
    const str = String(periode).trim();
    const match = str.match(/^(\d{4})-(\d{1,2})$/);
    if (match) {
        const mIdx = parseInt(match[2], 10);
        const bName = getNamaBulanIndo(mIdx);
        return `${bName || match[2]} ${match[1]}`;
    }
    return str;
}
window.formatBulanPeriode = formatBulanPeriode;

// ====================================================================
// ROLE ACCESS CONTROL (SUPER_ADMIN, ADMIN, BENDAHARA)
// ====================================================================

function getKeuanganActiveRole() {
    let r = (typeof ASNIdentity !== 'undefined' && ASNIdentity.currentRole) || 
            sessionStorage.getItem('ASN_ADMIN_ROLE') || 
            sessionStorage.getItem('mubarokah_admin_role') || 'SUPER_ADMIN';
    return String(r).toUpperCase().trim();
}
window.getKeuanganActiveRole = getKeuanganActiveRole;

function checkKeuanganRoleAccess() {
    const role = getKeuanganActiveRole();
    let isAllowed = ['SUPER_ADMIN', 'ADMIN', 'BENDAHARA'].includes(role);
    if (!isAllowed && typeof isModuleAllowedForRole === 'function') {
        isAllowed = isModuleAllowedForRole('keuangan', role) || isModuleAllowedForRole('akuntansi', role);
    }
    return { isAllowed, role };
}
window.checkKeuanganRoleAccess = checkKeuanganRoleAccess;

/**
 * Muat data lengkap dashboard Keuangan dengan pola SWR (Stale-While-Revalidate)
 */
async function loadAdminKeuanganData(forceRefresh = false) {
    const loader = document.getElementById('admin-keuangan-loader');
    const refreshIcon = document.getElementById('btn-refresh-keuangan-icon');

    // 0. Cek Hak Akses Role Khusus (SUPER_ADMIN, ADMIN, BENDAHARA)
    const roleCheck = checkKeuanganRoleAccess();
    const deniedEl = document.getElementById('keuangan-access-denied');
    const mainEl = document.getElementById('keuangan-main-content');
    const roleBadgeEl = document.getElementById('keuangan-operator-role');
    const roleIconEl = document.getElementById('keuangan-operator-icon');

    if (!roleCheck.isAllowed) {
        if (mainEl) mainEl.classList.add('hidden');
        if (deniedEl) {
            deniedEl.classList.remove('hidden');
            const roleNameEl = document.getElementById('keuangan-denied-role-name');
            if (roleNameEl) roleNameEl.innerText = roleCheck.role || "AKUN TERBATAS";
        }
        if (loader) loader.classList.add('hidden');
        return false;
    }

    if (deniedEl) deniedEl.classList.add('hidden');
    if (mainEl) mainEl.classList.remove('hidden');
    if (roleBadgeEl) {
        const roleLabels = {
            'SUPER_ADMIN': 'Super Admin',
            'ADMIN': 'Administrator',
            'BENDAHARA': 'Bendahara Pesantren'
        };
        roleBadgeEl.innerText = roleLabels[roleCheck.role] || roleCheck.role;
    }
    if (roleIconEl) {
        if (roleCheck.role === 'SUPER_ADMIN') {
            roleIconEl.className = "fa-solid fa-crown text-[8px] text-amber-500";
        } else if (roleCheck.role === 'ADMIN') {
            roleIconEl.className = "fa-solid fa-shield-halved text-[8px] text-indigo-500";
        } else {
            roleIconEl.className = "fa-solid fa-wallet text-[8px] text-emerald-600";
        }
    }

    if (refreshIcon && forceRefresh) {
        refreshIcon.classList.add('fa-spin');
        try {
            sessionStorage.removeItem(KEUANGAN_CACHE_KEY);
            localStorage.removeItem(KEUANGAN_CACHE_KEY);
        } catch (e) {}
        ASNKeuangan.cache = null;
    }

    // 1. Cek cache lokal untuk render instan (< 30ms)
    let hasRenderedFromCache = false;
    if (!forceRefresh) {
        let cached = ASNKeuangan.cache;
        if (!cached) {
            try {
                const stored = localStorage.getItem(KEUANGAN_CACHE_KEY) || sessionStorage.getItem(KEUANGAN_CACHE_KEY);
                if (stored) {
                    const parsed = JSON.parse(stored);
                    if (parsed && (parsed.data || parsed.tagihanList || parsed.students)) {
                        cached = parsed.data || parsed;
                        ASNKeuangan.cache = cached;
                    }
                }
            } catch (e) {
                console.warn("Gagal membaca cache Keuangan:", e);
            }
        }

        // Fallback: Jika cache keuangan belum ada, pinjam master santri dari window.adminStudentsData
        if (!cached && typeof window !== 'undefined' && Array.isArray(window.adminStudentsData) && window.adminStudentsData.length > 0) {
            cached = {
                success: true,
                summary: {
                    totalPendapatanBulanIni: 0,
                    totalTunggakan: 0,
                    countLunas: 0,
                    countBelumLunas: 0,
                    persentasePelunasan: 100,
                    totalSantriAktif: window.adminStudentsData.length
                },
                tarifList: [
                    { tarifId: "TRF-SPP-01", namaPos: "SPP & Syahriah Pesantren", kategori: "BULANAN", tipePeriode: "BULANAN", nominalDefault: 350000, program: "SEMUA", isActive: true },
                    { tarifId: "TRF-MKN-01", namaPos: "Katering & Makan Santri", kategori: "BULANAN", tipePeriode: "BULANAN", nominalDefault: 250000, program: "SEMUA", isActive: true },
                    { tarifId: "TRF-DU-01", namaPos: "Daftar Ulang Tahunan", kategori: "TAHUNAN", tipePeriode: "TAHUNAN", nominalDefault: 500000, program: "SEMUA", isActive: true }
                ],
                tagihanList: [],
                recentTransactions: [],
                students: window.adminStudentsData.map(st => ({
                    studentId: st.studentId || st.id,
                    nis: st.nis || "",
                    name: st.name || st.nama,
                    gender: (st.gender || "L").toUpperCase(),
                    program: st.program || "Tahfidz",
                    photoUrl: st.photoUrl || st.foto || "",
                    status: "AKTIF"
                }))
            };
        }

        if (cached && (cached.success || cached.status === "success")) {
            ASNKeuangan.data = cached;
            renderKeuanganSummaryCards();
            renderKeuanganTarifTable();
            populateKeuanganTagihanProgramFilter();
            filterKeuanganTagihan();
            renderKeuanganTransaksiTable();
            renderKeuanganPengeluaranTable();
            populateKategoriPengeluaranDropdown();
            if (ASNKeuangan.activeTab === 'tutup-kasir') loadTutupKasirRealtime();
            if (ASNKeuangan.activeTab === 'laporan') renderKeuanganLaporanView();
            hasRenderedFromCache = true;
            if (loader) loader.classList.add('hidden');
        }
    }

    if (!hasRenderedFromCache && loader) {
        loader.classList.remove('hidden');
    }

    if (ASNKeuangan._fetchPromise) {
        return ASNKeuangan._fetchPromise;
    }

    ASNKeuangan._fetchPromise = (async () => {
        try {
            const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
            let response;
            try {
                response = await apiPost("keuangan.dashboard", { token });
            } catch (errPost) {
                response = await apiGet("keuangan.dashboard", token ? { token } : {});
            }

            if (response && (response.success || response.status === "success")) {
                ASNKeuangan.data = response;
                ASNKeuangan.cache = response;

                try {
                    const payloadCache = JSON.stringify({ data: response, timestamp: Date.now() });
                    localStorage.setItem(KEUANGAN_CACHE_KEY, payloadCache);
                    sessionStorage.setItem(KEUANGAN_CACHE_KEY, payloadCache);
                } catch (e) {}

                renderKeuanganSummaryCards();
                renderKeuanganTarifTable();
                populateKeuanganTagihanProgramFilter();
                filterKeuanganTagihan();
                renderKeuanganTransaksiTable();
                renderKeuanganPengeluaranTable();
                populateKategoriPengeluaranDropdown();
                if (ASNKeuangan.activeTab === 'tutup-kasir') loadTutupKasirRealtime();
                if (ASNKeuangan.activeTab === 'laporan') renderKeuanganLaporanView();

                if (forceRefresh && typeof showToast === 'function') {
                    showToast("✅ Data Keuangan berhasil disinkronkan.");
                }
            } else {
                console.warn("Respon Keuangan tidak sukses:", response);
            }
        } catch (err) {
            console.error("Gagal sinkronisasi data keuangan:", err);
            if (!hasRenderedFromCache && typeof showToast === 'function') {
                showToast("⚠️ Menampilkan data offline / lokal.");
            }
        } finally {
            ASNKeuangan._fetchPromise = null;
            if (loader) loader.classList.add('hidden');
            if (refreshIcon) refreshIcon.classList.remove('fa-spin');
        }
    })();

    return ASNKeuangan._fetchPromise;
}
window.loadAdminKeuanganData = loadAdminKeuanganData;

/**
 * Inisialisasi sheet keuangan langsung dari tombol UI jika belum dibuat
 */
async function initKeuanganDatabaseSheets() {
    if (!confirm("Inisialisasi tabel Keuangan (Tarif, Tagihan, dan Transaksi) di Google Spreadsheet sekarang?")) return;
    try {
        if (typeof showToast === 'function') showToast("⏳ Menginisialisasi sheet keuangan...");
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.initSheets", { token });
        if (res && res.success) {
            if (typeof showToast === 'function') showToast("✅ Sheet Keuangan berhasil diinisialisasi.");
            loadAdminKeuanganData(true);
        } else {
            alert("Gagal inisialisasi sheet: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        alert("Error: " + e.message);
    }
}
window.initKeuanganDatabaseSheets = initKeuanganDatabaseSheets;

/**
 * Parser tanggal yang tahan terhadap format ISO maupun format lokal Indonesia (mis. "6 Des 2026", "06/12/2026").
 */
function parseKeuanganDate(raw) {
    if (!raw) return null;
    if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;
    const str = String(raw).trim();
    if (!str) return null;

    const bulanMap = {
        jan: 0, januari: 0, feb: 1, februari: 1, mar: 2, maret: 2,
        apr: 3, april: 3, mei: 4, jun: 5, juni: 5, jul: 6, juli: 6,
        agu: 7, ags: 7, agustus: 7, sep: 8, sept: 8, september: 8,
        okt: 9, oktober: 9, nov: 10, november: 10, des: 11, desember: 11
    };

    const indoMatch = str.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})/);
    if (indoMatch) {
        const m = bulanMap[indoMatch[2].toLowerCase()];
        if (m !== undefined) {
            return new Date(Number(indoMatch[3]), m, Number(indoMatch[1]));
        }
    }

    const slashMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (slashMatch) {
        return new Date(Number(slashMatch[3]), Number(slashMatch[2]) - 1, Number(slashMatch[1]));
    }

    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
}
window.parseKeuanganDate = parseKeuanganDate;

/**
 * Hitung ringkasan KPI Keuangan secara terpusat dengan fallback dari recentTransactions.
 */
function computeKeuanganSummary() {
    const sum = ASNKeuangan.data.summary || {};
    let totalMasuk = Number(sum.totalPendapatanBulanIni) || 0;
    const totalKeluar = Number(sum.totalPengeluaranBulanIni) || 0;

    if (totalMasuk === 0 && Array.isArray(ASNKeuangan.data.recentTransactions) && ASNKeuangan.data.recentTransactions.length > 0) {
        const now = new Date();
        const curMonth = now.getMonth();
        const curYear = now.getFullYear();
        totalMasuk = ASNKeuangan.data.recentTransactions.reduce((acc, trx) => {
            const st = String(trx.status || '').toLowerCase();
            if (st.includes('batal') || st.includes('void') || st.includes('gagal') || st.includes('pending')) return acc;
            const d = parseKeuanganDate(trx.tanggal || trx.createdAt || trx.date);
            if (d && d.getMonth() === curMonth && d.getFullYear() === curYear) {
                return acc + (Number(trx.nominalTotal || trx.nominal || trx.total || trx.amount) || 0);
            }
            return acc;
        }, 0);
    }

    const surplusDefisit = (sum.surplusDefisit !== undefined && Number(sum.surplusDefisit) !== 0)
        ? Number(sum.surplusDefisit)
        : (totalMasuk - totalKeluar);

    return { sum, totalMasuk, totalKeluar, surplusDefisit };
}

/**
 * Render Kartu Statistik Ringkasan Keuangan (Inflow, Outflow, Surplus-Defisit, Piutang, Kepatuhan)
 */
function renderKeuanganSummaryCards() {
    const { sum, totalMasuk, totalKeluar, surplusDefisit } = computeKeuanganSummary();
    const elPendapatan = document.getElementById('keuangan-stat-pendapatan');
    const elPengeluaran = document.getElementById('keuangan-stat-pengeluaran');
    const elSurplus = document.getElementById('keuangan-stat-surplus');
    const elTunggakan = document.getElementById('keuangan-stat-tunggakan');
    const elLunas = document.getElementById('keuangan-stat-lunas');
    const elPersen = document.getElementById('keuangan-stat-persentase');

    if (elPendapatan) elPendapatan.innerText = formatRupiah(totalMasuk);
    if (elPengeluaran) elPengeluaran.innerText = formatRupiah(totalKeluar);

    if (elSurplus) {
        if (surplusDefisit >= 0) {
            elSurplus.innerText = formatRupiah(surplusDefisit);
            elSurplus.className = "text-sm sm:text-base md:text-lg font-black text-teal-700 dark:text-teal-300";
        } else {
            elSurplus.innerText = `-${formatRupiah(Math.abs(surplusDefisit))}`;
            elSurplus.className = "text-sm sm:text-base md:text-lg font-black text-rose-600 dark:text-rose-400";
        }
    }

    if (elTunggakan) elTunggakan.innerText = formatRupiah(sum.totalTunggakan || 0);
    if (elLunas) elLunas.innerText = `(${sum.countLunas || 0} Lunas / ${sum.countBelumLunas || 0} Belum)`;
    if (elPersen) elPersen.innerText = `${sum.persentasePelunasan || 100}%`;

    // Sinkronisasi KPI Ringkasan View Akuntansi & Pembukuan
    const elAkunInflow = document.getElementById('akuntansi-stat-inflow');
    const elAkunOutflow = document.getElementById('akuntansi-stat-outflow');
    const elAkunSurplus = document.getElementById('akuntansi-stat-surplus');
    const elAkunPiutang = document.getElementById('akuntansi-stat-piutang');
    if (elAkunInflow) elAkunInflow.innerText = formatRupiah(totalMasuk);
    if (elAkunOutflow) elAkunOutflow.innerText = formatRupiah(totalKeluar);
    if (elAkunSurplus) {
        if (surplusDefisit >= 0) {
            elAkunSurplus.innerText = formatRupiah(surplusDefisit);
            elAkunSurplus.className = "text-sm sm:text-base md:text-lg font-black text-teal-700 dark:text-teal-300";
        } else {
            elAkunSurplus.innerText = `-${formatRupiah(Math.abs(surplusDefisit))}`;
            elAkunSurplus.className = "text-sm sm:text-base md:text-lg font-black text-rose-600 dark:text-rose-400";
        }
    }
    if (elAkunPiutang) elAkunPiutang.innerText = formatRupiah(sum.totalTunggakan || 0);

    // Badge Pending Konfirmasi Transfer (Fase 3)
    const pendingCount = Number(sum.pendingKonfirmasiCount) || 0;
    const badgePending = document.getElementById('keuangan-badge-pending-count');
    if (badgePending) {
        if (pendingCount > 0) {
            badgePending.innerText = pendingCount;
            badgePending.classList.remove('hidden');
        } else {
            badgePending.classList.add('hidden');
        }
    }
}
window.renderKeuanganSummaryCards = renderKeuanganSummaryCards;

const KEUANGAN_SANTRI_TABS = ['pos', 'tagihan', 'verifikasi', 'broadcast', 'tabungan', 'kantin'];
const AKUNTANSI_TABS = ['transaksi', 'pengeluaran', 'tutup-kasir', 'laporan', 'analytics', 'tarif'];

const KEUANGAN_TAB_META = {
    'pos': { title: 'Kasir Cepat (POS)', subtitle: 'Kasir Pembayaran & Tagihan Santri' },
    'tagihan': { title: 'Tagihan Santri', subtitle: 'Daftar Tagihan & Generator Tagihan Bulanan' },
    'verifikasi': { title: 'Verifikasi Transfer', subtitle: 'Validasi Pembayaran Non-Tunai Wali Santri' },
    'broadcast': { title: 'WhatsApp Billing', subtitle: 'Broadcast & Pengingat Tagihan Santri' },
    'tabungan': { title: 'Uang Saku & Tabungan', subtitle: 'Tabungan & Dompet Digital Santri' },
    'kantin': { title: 'Kantin Cashless', subtitle: 'Kasir Transaksi Santri Non-Tunai' }
};

const AKUNTANSI_TAB_META = {
    'transaksi': { title: 'Buku Kas Masuk', subtitle: 'Riwayat Pembayaran & Kas Masuk' },
    'pengeluaran': { title: 'Kas Keluar (Beban)', subtitle: 'Pencatatan Beban & Biaya Operasional' },
    'tutup-kasir': { title: 'Tutup Kasir Harian', subtitle: 'Rekonsiliasi Kas Shift & Fisik Uang' },
    'laporan': { title: 'Laporan Arus Kas', subtitle: 'Rekapitulasi Arus Kas, Surplus/Defisit & Neraca' },
    'analytics': { title: 'Executive Analytics', subtitle: 'Grafik Analitik & Rasio Kepatuhan' },
    'tarif': { title: 'Master Tarif Biaya', subtitle: 'Master Pos & Tarif Biaya Pesantren' }
};

function syncKeuanganSidebarAndBreadcrumb(tabName) {
    const meta = KEUANGAN_TAB_META[tabName] || { title: 'Kasir & Keuangan Santri', subtitle: 'Kasir Pembayaran & Tagihan Santri' };
    
    // 1. Sync Sidebar Items
    document.querySelectorAll('.admin-nav-item[data-view="keuangan"]').forEach(btn => {
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active', 'text-brand-700', 'bg-brand-50', 'font-bold');
            btn.classList.remove('text-slate-500');
        } else {
            btn.classList.remove('active', 'text-brand-700', 'bg-brand-50', 'font-bold');
            btn.classList.add('text-slate-500');
        }
    });

    // 2. Sync Breadcrumb Desktop
    const sep1 = document.getElementById('admin-breadcrumb-sep-1');
    const catEl = document.getElementById('admin-breadcrumb-category');
    const sep2 = document.getElementById('admin-breadcrumb-sep-2');
    const curEl = document.getElementById('admin-breadcrumb-current');
    if (sep1) sep1.classList.remove('hidden');
    if (catEl) {
        catEl.textContent = 'Keuangan';
        catEl.classList.remove('hidden');
    }
    if (sep2) sep2.classList.remove('hidden');
    if (curEl) {
        curEl.textContent = meta.title;
        curEl.classList.remove('hidden');
    }

    // 3. Sync Subview Heading inside Keuangan panel
    const headEl = document.getElementById('keuangan-subview-heading');
    if (headEl && meta.subtitle) {
        headEl.textContent = meta.subtitle;
    }

    // 4. Sync Mobile Header Badge
    const mobHeaderBadge = document.getElementById('admin-mobile-header-badge');
    if (mobHeaderBadge) mobHeaderBadge.textContent = meta.title;
}
window.syncKeuanganSidebarAndBreadcrumb = syncKeuanganSidebarAndBreadcrumb;

function syncAkuntansiSidebarAndBreadcrumb(tabName) {
    const meta = AKUNTANSI_TAB_META[tabName] || { title: 'Akuntansi & Buku Kas', subtitle: 'Akuntansi & Laporan Arus Kas Pesantren' };
    
    // 1. Sync Sidebar Items
    document.querySelectorAll('.admin-nav-item[data-view="akuntansi"]').forEach(btn => {
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active', 'text-brand-700', 'bg-brand-50', 'font-bold');
            btn.classList.remove('text-slate-500');
        } else {
            btn.classList.remove('active', 'text-brand-700', 'bg-brand-50', 'font-bold');
            btn.classList.add('text-slate-500');
        }
    });

    // 2. Sync Breadcrumb Desktop
    const sep1 = document.getElementById('admin-breadcrumb-sep-1');
    const catEl = document.getElementById('admin-breadcrumb-category');
    const sep2 = document.getElementById('admin-breadcrumb-sep-2');
    const curEl = document.getElementById('admin-breadcrumb-current');
    if (sep1) sep1.classList.remove('hidden');
    if (catEl) {
        catEl.textContent = 'Akuntansi';
        catEl.classList.remove('hidden');
    }
    if (sep2) sep2.classList.remove('hidden');
    if (curEl) {
        curEl.textContent = meta.title;
        curEl.classList.remove('hidden');
    }

    // 3. Sync Subview Heading inside Akuntansi panel
    const headEl = document.getElementById('akuntansi-subview-heading');
    if (headEl && meta.subtitle) {
        headEl.textContent = meta.subtitle;
    }

    // 4. Sync Mobile Header Badge
    const mobHeaderBadge = document.getElementById('admin-mobile-header-badge');
    if (mobHeaderBadge) mobHeaderBadge.textContent = meta.title;
}
window.syncAkuntansiSidebarAndBreadcrumb = syncAkuntansiSidebarAndBreadcrumb;

/**
 * Berpindah Tab di Modul 1: Keuangan & Kasir Santri (Front-Office)
 */
function switchKeuanganTab(tabName) {
    if (AKUNTANSI_TABS.includes(tabName)) {
        if (typeof showAdminView === 'function') showAdminView('akuntansi');
        switchAkuntansiTab(tabName);
        return;
    }

    ASNKeuangan.activeTab = tabName;
    syncKeuanganSidebarAndBreadcrumb(tabName);

    KEUANGAN_SANTRI_TABS.forEach(t => {
        const btn = document.getElementById(`tab-btn-keuangan-${t}`);
        const view = document.getElementById(`keuangan-panel-${t}`);
        if (btn) {
            if (t === tabName) {
                btn.className = "px-3.5 py-2 rounded-xl text-xs font-bold transition bg-emerald-600 text-white shadow-sm flex items-center gap-1.5 shrink-0";
            } else {
                btn.className = "px-3.5 py-2 rounded-xl text-xs font-bold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1c2836] flex items-center gap-1.5 shrink-0";
            }
        }
        if (view) {
            if (t === tabName) view.classList.remove('hidden');
            else view.classList.add('hidden');
        }
    });

    if (tabName === 'pos') {
        const input = document.getElementById('keuangan-pos-search-input');
        if (input) setTimeout(() => input.focus(), 150);
    } else if (tabName === 'tagihan') {
        filterKeuanganTagihan();
    } else if (tabName === 'verifikasi') {
        renderKeuanganVerifikasiTable();
    } else if (tabName === 'broadcast') {
        loadBroadcastTagihanData();
    } else if (tabName === 'tabungan') {
        loadTabunganDashboardData();
    } else if (tabName === 'kantin') {
        initKantinCashlessPOS();
    }
}
window.switchKeuanganTab = switchKeuanganTab;

/**
 * Berpindah Tab di Modul 2: Akuntansi & Pembukuan (Back-Office & Tata Kelola)
 */
function switchAkuntansiTab(tabName) {
    if (KEUANGAN_SANTRI_TABS.includes(tabName)) {
        if (typeof showAdminView === 'function') showAdminView('keuangan');
        switchKeuanganTab(tabName);
        return;
    }

    ASNKeuangan.activeAkuntansiTab = tabName;
    syncAkuntansiSidebarAndBreadcrumb(tabName);

    AKUNTANSI_TABS.forEach(t => {
        const btn = document.getElementById(`tab-btn-akuntansi-${t}`) || document.getElementById(`tab-btn-keuangan-${t}`);
        const view = document.getElementById(`keuangan-panel-${t}`);
        if (btn) {
            if (t === tabName) {
                btn.className = "px-3.5 py-2 rounded-xl text-xs font-bold transition bg-teal-600 text-white shadow-sm flex items-center gap-1.5 shrink-0";
            } else {
                btn.className = "px-3.5 py-2 rounded-xl text-xs font-bold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1c2836] flex items-center gap-1.5 shrink-0";
            }
        }
        if (view) {
            if (t === tabName) view.classList.remove('hidden');
            else view.classList.add('hidden');
        }
    });

    if (tabName === 'transaksi') {
        renderKeuanganTransaksiTable();
    } else if (tabName === 'pengeluaran') {
        renderKeuanganPengeluaranTable();
        populateKategoriPengeluaranDropdown();
    } else if (tabName === 'tutup-kasir') {
        loadTutupKasirRealtime();
    } else if (tabName === 'laporan') {
        renderKeuanganLaporanView();
    } else if (tabName === 'analytics') {
        loadExecutiveAnalyticsData();
    } else if (tabName === 'tarif') {
        renderKeuanganTarifTable();
        populateKeuanganTarifProgramDropdown();
    }
}
window.switchAkuntansiTab = switchAkuntansiTab;

