// ====================================================================
// SUB-MODUL 1: KASIR CEPAT (QUICK POS)
// ====================================================================

/**
 * Autocomplete pencarian santri di loket POS
 */
function onKeuanganPOSSearch(query) {
    const q = String(query || "").trim().toLowerCase();
    const dropdown = document.getElementById('keuangan-pos-search-results');
    if (!dropdown) return;

    if (!q || q.length < 1) {
        dropdown.classList.add('hidden');
        dropdown.innerHTML = '';
        return;
    }

    const students = ASNKeuangan.data.students || [];
    const matches = students.filter(st => {
        const name = (st.name || "").toLowerCase();
        const nis = (st.nis || "").toLowerCase();
        const prog = (st.program || "").toLowerCase();
        return name.includes(q) || nis.includes(q) || prog.includes(q);
    }).slice(0, 8); // Ambil maksimal 8 matches

    if (matches.length === 0) {
        dropdown.innerHTML = `
            <div class="p-3 text-xs text-slate-400 text-center">
                <i class="fa-solid fa-circle-exclamation mr-1"></i> Tidak ditemukan santri dengan kata kunci tersebut.
            </div>
        `;
        dropdown.classList.remove('hidden');
        return;
    }

    let html = '';
    matches.forEach(st => {
        html += `
            <div onclick="selectKeuanganPOSStudent('${escapeHtml(st.studentId)}')"
                class="p-2.5 hover:bg-emerald-50 dark:hover:bg-[#1a2b3c] cursor-pointer flex items-center justify-between border-b border-slate-100 dark:border-[#253447] last:border-0 transition">
                <div class="flex items-center space-x-2.5">
                    <div class="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-center shrink-0 border border-emerald-200 dark:border-emerald-800">
                        ${st.photoUrl ? `<img src="${escapeHtml(st.photoUrl)}" class="w-full h-full rounded-full object-cover">` : `<i class="fa-solid fa-user text-xs"></i>`}
                    </div>
                    <div>
                        <div class="text-xs font-bold text-slate-800 dark:text-slate-100 leading-snug">${escapeHtml(st.name)}</div>
                        <div class="text-[10px] text-slate-400">NIS: ${escapeHtml(st.nis || "-")} • Program: ${escapeHtml(st.program || "Tahfidz")}</div>
                    </div>
                </div>
                <span class="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200/50">
                    Pilih
                </span>
            </div>
        `;
    });

    dropdown.innerHTML = html;
    dropdown.classList.remove('hidden');
}
window.onKeuanganPOSSearch = onKeuanganPOSSearch;

/**
 * Pilih Santri di Loket POS
 */
function selectKeuanganPOSStudent(studentId) {
    const dropdown = document.getElementById('keuangan-pos-search-results');
    if (dropdown) dropdown.classList.add('hidden');

    const students = ASNKeuangan.data.students || [];
    const st = students.find(s => String(s.studentId) === String(studentId));
    if (!st) return;

    ASNKeuangan.pos.selectedStudent = st;
    ASNKeuangan.pos.selectedTagihanIds = new Set();
    ASNKeuangan.pos.selectedTagihanMap = {};
    ASNKeuangan.pos.nominalDiterima = 0;
    ASNKeuangan.pos.topupNominal = 0;
    ASNKeuangan.pos.topupCatatan = "";

    // Render Info Santri
    const cardEl = document.getElementById('keuangan-pos-student-card');
    const emptyEl = document.getElementById('keuangan-pos-empty-prompt');
    const nameEl = document.getElementById('keuangan-pos-st-name');
    const nisEl = document.getElementById('keuangan-pos-st-nis');
    const progEl = document.getElementById('keuangan-pos-st-program');
    const photoEl = document.getElementById('keuangan-pos-st-photo');

    if (nameEl) nameEl.innerText = st.name;
    if (nisEl) nisEl.innerText = `NIS: ${st.nis || '-'}`;
    if (progEl) progEl.innerText = `${st.program || 'Tahfidz'} • ${st.gender === 'P' ? 'Santriwati' : 'Santri'}`;
    if (photoEl) {
        if (st.photoUrl) {
            photoEl.innerHTML = `<img src="${escapeHtml(st.photoUrl)}" class="w-full h-full rounded-full object-cover">`;
        } else {
            photoEl.innerHTML = `<i class="fa-solid fa-user text-base text-emerald-700 dark:text-emerald-300"></i>`;
        }
    }

    if (cardEl) cardEl.classList.remove('hidden');
    if (emptyEl) emptyEl.classList.add('hidden');

    // Reset dan tampilkan Kotak Topup Tabungan Loket POS
    const topupCard = document.getElementById('keuangan-pos-topup-card');
    const topupToggle = document.getElementById('keuangan-pos-topup-toggle');
    const topupPanel = document.getElementById('keuangan-pos-topup-panel');
    const topupInp = document.getElementById('keuangan-pos-topup-nominal');
    const topupNote = document.getElementById('keuangan-pos-topup-catatan');
    const saldoInfo = document.getElementById('keuangan-pos-current-saldo-info');

    if (topupCard) topupCard.classList.remove('hidden');
    if (topupToggle) topupToggle.checked = false;
    if (topupPanel) topupPanel.classList.add('hidden');
    if (topupInp) topupInp.value = '';
    if (topupNote) topupNote.value = '';

    if (saldoInfo) {
        let curSaldo = 0;
        if (ASNTabunganData && Array.isArray(ASNTabunganData.accounts)) {
            const acc = ASNTabunganData.accounts.find(a => String(a.studentId).trim() === String(st.studentId).trim());
            if (acc) curSaldo = acc.saldoTabungan || acc.saldo || 0;
        }
        saldoInfo.innerText = `Saldo saat ini: ${formatRupiah(curSaldo)}`;
    }

    // Ambil tagihan santri ini
    renderKeuanganPOSTagihanList();
}
window.selectKeuanganPOSStudent = selectKeuanganPOSStudent;

/**
 * Render daftar tagihan yang belum lunas milik santri terpilih di loket POS
 */
function renderKeuanganPOSTagihanList() {
    const container = document.getElementById('keuangan-pos-tagihan-container');
    if (!container) return;

    const st = ASNKeuangan.pos.selectedStudent;
    if (!st) {
        container.innerHTML = `<p class="text-xs text-slate-400 text-center py-6">Pilih santri terlebih dahulu untuk menampilkan tagihan.</p>`;
        return;
    }

    const allTagihan = ASNKeuangan.data.tagihanList || [];
    const stTagihan = allTagihan.filter(t => String(t.studentId) === String(st.studentId) && t.status !== "LUNAS");

    if (stTagihan.length === 0) {
        container.innerHTML = `
            <div class="p-6 text-center bg-emerald-50/60 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 space-y-2">
                <i class="fa-solid fa-circle-check text-2xl text-emerald-600 dark:text-emerald-400"></i>
                <div class="text-xs font-bold text-emerald-800 dark:text-emerald-200">Alhamdulillah, Tidak Ada Tagihan Tertunggak!</div>
                <p class="text-[11px] text-slate-500">Seluruh tagihan ananda ${escapeHtml(st.name)} telah lunas.</p>
                <div class="pt-2">
                    <button type="button" onclick="openGenerateBulkTagihanModal()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition">
                        <i class="fa-solid fa-plus-circle mr-1"></i> Terbitkan Tagihan Baru
                    </button>
                </div>
            </div>
        `;
        calcKeuanganPOSTotal();
        return;
    }

    let html = `
        <div class="space-y-2">
            <div class="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-[#253447]">
                <span class="text-[11px] font-bold text-slate-500 uppercase">Pilih Tagihan yang Dibayar:</span>
                <button type="button" onclick="toggleSelectAllPOSTagihan()" class="text-[11px] font-bold text-emerald-600 hover:text-emerald-700">
                    Pilih Semua
                </button>
            </div>
    `;

    stTagihan.forEach(t => {
        const isChecked = ASNKeuangan.pos.selectedTagihanIds.has(t.tagihanId);
        const sisa = t.sisaTagihan !== undefined ? t.sisaTagihan : t.nominalTagihan;
        const curBayar = ASNKeuangan.pos.selectedTagihanMap[t.tagihanId] !== undefined ? ASNKeuangan.pos.selectedTagihanMap[t.tagihanId] : sisa;

        html += `
            <div class="p-3 rounded-2xl border transition ${isChecked ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 shadow-sm' : 'bg-white dark:bg-[#15202d] border-slate-200 dark:border-[#253447]'}">
                <div class="flex items-start justify-between gap-2">
                    <label class="flex items-start space-x-2.5 cursor-pointer select-none flex-1">
                        <input type="checkbox" onchange="toggleKeuanganPOSTagihan('${escapeHtml(t.tagihanId)}', this.checked, ${sisa})"
                            class="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" ${isChecked ? 'checked' : ''}>
                        <div>
                            <div class="text-xs font-bold text-slate-800 dark:text-slate-100">${escapeHtml(t.namaPos)}</div>
                            <div class="text-[10px] text-slate-400">Periode: <strong class="text-slate-600 dark:text-slate-300">${escapeHtml(t.periode)}${formatBulanPeriode(t.periode) ? ` (${escapeHtml(formatBulanPeriode(t.periode))})` : ''}</strong> • Jatuh Tempo: ${t.dueDate || '-'}</div>
                            ${t.status === 'SEBAGIAN' ? `<span class="inline-block mt-1 text-[9px] font-extrabold text-amber-600 bg-amber-50 dark:bg-amber-950 px-1.5 py-0.5 rounded border border-amber-200">Cicil (Sudah Masuk: ${formatRupiah(t.nominalTerbayar)})</span>` : ''}
                        </div>
                    </label>
                    <div class="text-right shrink-0">
                        <span class="text-xs font-black text-slate-800 dark:text-slate-100 block">${formatRupiah(sisa)}</span>
                        <span class="text-[9px] text-slate-400">Sisa Tagihan</span>
                    </div>
                </div>

                ${isChecked ? `
                    <div class="mt-2.5 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40 flex items-center justify-between gap-2">
                        <span class="text-[10px] text-slate-500 font-semibold">Nominal Bayar:</span>
                        <div class="relative w-36">
                            <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold">Rp</span>
                            <input type="number" value="${curBayar}" max="${sisa}" min="1000" step="5000"
                                oninput="updateKeuanganPOSBayarNominal('${escapeHtml(t.tagihanId)}', this.value, ${sisa})"
                                class="w-full pl-7 pr-2 py-1 text-right text-xs font-bold rounded-lg border border-slate-300 dark:border-[#2c3d52] bg-white dark:bg-[#1c2836] focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    });

    html += `</div>`;
    container.innerHTML = html;
    calcKeuanganPOSTotal();
}
window.renderKeuanganPOSTagihanList = renderKeuanganPOSTagihanList;

function toggleSelectAllPOSTagihan() {
    const st = ASNKeuangan.pos.selectedStudent;
    if (!st) return;

    const allTagihan = ASNKeuangan.data.tagihanList || [];
    const stTagihan = allTagihan.filter(t => String(t.studentId) === String(st.studentId) && t.status !== "LUNAS");

    const allChecked = stTagihan.every(t => ASNKeuangan.pos.selectedTagihanIds.has(t.tagihanId));

    if (allChecked) {
        ASNKeuangan.pos.selectedTagihanIds.clear();
        ASNKeuangan.pos.selectedTagihanMap = {};
    } else {
        stTagihan.forEach(t => {
            ASNKeuangan.pos.selectedTagihanIds.add(t.tagihanId);
            const sisa = t.sisaTagihan !== undefined ? t.sisaTagihan : t.nominalTagihan;
            ASNKeuangan.pos.selectedTagihanMap[t.tagihanId] = sisa;
        });
    }

    renderKeuanganPOSTagihanList();
}
window.toggleSelectAllPOSTagihan = toggleSelectAllPOSTagihan;

function toggleKeuanganPOSTagihan(tagihanId, checked, maxSisa) {
    if (checked) {
        ASNKeuangan.pos.selectedTagihanIds.add(tagihanId);
        ASNKeuangan.pos.selectedTagihanMap[tagihanId] = maxSisa;
    } else {
        ASNKeuangan.pos.selectedTagihanIds.delete(tagihanId);
        delete ASNKeuangan.pos.selectedTagihanMap[tagihanId];
    }
    renderKeuanganPOSTagihanList();
}
window.toggleKeuanganPOSTagihan = toggleKeuanganPOSTagihan;

function updateKeuanganPOSBayarNominal(tagihanId, val, maxSisa) {
    let num = Number(val) || 0;
    if (num > maxSisa) num = maxSisa;
    ASNKeuangan.pos.selectedTagihanMap[tagihanId] = num;
    calcKeuanganPOSTotal();
}
window.updateKeuanganPOSBayarNominal = updateKeuanganPOSBayarNominal;

function toggleKeuanganPOSTopup(isChecked) {
    const panel = document.getElementById('keuangan-pos-topup-panel');
    const input = document.getElementById('keuangan-pos-topup-nominal');
    if (isChecked) {
        if (panel) panel.classList.remove('hidden');
        if (!ASNKeuangan.pos.topupNominal || ASNKeuangan.pos.topupNominal <= 0) {
            ASNKeuangan.pos.topupNominal = 50000;
            if (input) input.value = 50000;
        }
    } else {
        if (panel) panel.classList.add('hidden');
        ASNKeuangan.pos.topupNominal = 0;
        if (input) input.value = '';
    }
    calcKeuanganPOSTotal();
}
window.toggleKeuanganPOSTopup = toggleKeuanganPOSTopup;

function setKeuanganPOSTopupPreset(nom) {
    ASNKeuangan.pos.topupNominal = Number(nom) || 0;
    const input = document.getElementById('keuangan-pos-topup-nominal');
    if (input) input.value = nom;
    calcKeuanganPOSTotal();
}
window.setKeuanganPOSTopupPreset = setKeuanganPOSTopupPreset;

function onKeuanganPOSTopupChanged(val) {
    ASNKeuangan.pos.topupNominal = Math.max(0, Number(val) || 0);
    calcKeuanganPOSTotal();
}
window.onKeuanganPOSTopupChanged = onKeuanganPOSTopupChanged;

/**
 * Hitung kalkulasi total tagihan, uang diterima, dan kembalian di loket POS
 */
function calcKeuanganPOSTotal() {
    let tagihanSubtotal = 0;
    Object.values(ASNKeuangan.pos.selectedTagihanMap).forEach(v => {
        tagihanSubtotal += Number(v) || 0;
    });

    const topupSubtotal = Number(ASNKeuangan.pos.topupNominal) || 0;
    const subtotal = tagihanSubtotal + topupSubtotal;

    const elSubtotal = document.getElementById('keuangan-pos-total-tagihan');
    const elBreakdown = document.getElementById('keuangan-pos-breakdown-display');
    const elKembalian = document.getElementById('keuangan-pos-kembalian');
    const btnSubmit = document.getElementById('keuangan-pos-btn-submit');
    const inputDiterima = document.getElementById('keuangan-pos-input-diterima');

    if (elSubtotal) elSubtotal.innerText = formatRupiah(subtotal);

    if (elBreakdown) {
        if (topupSubtotal > 0) {
            elBreakdown.classList.remove('hidden');
            elBreakdown.innerText = `Tagihan: ${formatRupiah(tagihanSubtotal)} • Uang Saku: ${formatRupiah(topupSubtotal)}`;
        } else {
            elBreakdown.classList.add('hidden');
        }
    }

    let diterima = Number(inputDiterima ? inputDiterima.value : 0) || 0;
    // Jika metode bukan Tunai (Transfer / QRIS / Midtrans), otomatis nominal diterima = subtotal
    const metode = ASNKeuangan.pos.metodeBayar;
    if (metode !== 'TUNAI') {
        diterima = subtotal;
        if (inputDiterima) inputDiterima.value = subtotal;
    }

    const kembalian = Math.max(0, diterima - subtotal);
    if (elKembalian) {
        elKembalian.innerText = formatRupiah(kembalian);
        if (diterima < subtotal && subtotal > 0 && metode === 'TUNAI') {
            elKembalian.innerText = "Kurang " + formatRupiah(subtotal - diterima);
            elKembalian.className = "text-sm font-black text-rose-600";
        } else {
            elKembalian.className = "text-sm font-black text-emerald-600 dark:text-emerald-400";
        }
    }

    if (btnSubmit) {
        const canSubmit = subtotal > 0 && (diterima >= subtotal || metode !== 'TUNAI');
        btnSubmit.disabled = !canSubmit;
        if (canSubmit) {
            btnSubmit.classList.remove('opacity-50', 'cursor-not-allowed');
        } else {
            btnSubmit.classList.add('opacity-50', 'cursor-not-allowed');
        }
    }

    // Update Floating Sticky Bottom Bar khusus Mobile POS
    const mobileBar = document.getElementById('keuangan-pos-mobile-bar');
    const mobileTotal = document.getElementById('keuangan-pos-mobile-total');
    const mobileCount = document.getElementById('keuangan-pos-mobile-count');
    const selCount = ASNKeuangan.pos.selectedTagihanIds.size;

    if (mobileTotal) mobileTotal.innerText = formatRupiah(subtotal);
    let countText = `${selCount} Tagihan Dipilih`;
    if (topupSubtotal > 0) {
        countText = selCount > 0 ? `${selCount} Tagihan + Uang Saku` : `Topup Uang Saku Saja`;
    }
    if (mobileCount) mobileCount.innerText = countText;

    if (mobileBar) {
        if (subtotal > 0 && (selCount > 0 || topupSubtotal > 0)) {
            mobileBar.classList.remove('hidden');
        } else {
            mobileBar.classList.add('hidden');
        }
    }
}
window.calcKeuanganPOSTotal = calcKeuanganPOSTotal;

function scrollKeuanganPOSToCheckout() {
    const target = document.getElementById('keuangan-pos-wrap-diterima') || document.getElementById('keuangan-pos-btn-submit');
    if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const btn = document.getElementById('keuangan-pos-btn-submit');
        if (btn) {
            btn.classList.add('ring-4', 'ring-emerald-400');
            setTimeout(() => btn.classList.remove('ring-4', 'ring-emerald-400'), 1500);
        }
    }
}
window.scrollKeuanganPOSToCheckout = scrollKeuanganPOSToCheckout;

function setKeuanganPOSMetode(metode) {
    ASNKeuangan.pos.metodeBayar = metode;
    const btns = ['TUNAI', 'TRANSFER_BCA', 'TRANSFER_BRI', 'QRIS', 'MIDTRANS'];
    btns.forEach(m => {
        const el = document.getElementById(`keuangan-metode-btn-${m}`);
        if (el) {
            if (m === metode) {
                el.className = "px-2.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow-sm border border-emerald-600";
            } else {
                el.className = "px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-[#1c2836] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#253447]";
            }
        }
    });

    const wrapDiterima = document.getElementById('keuangan-pos-wrap-diterima');
    if (wrapDiterima) {
        if (metode === 'TUNAI') wrapDiterima.classList.remove('hidden');
        else wrapDiterima.classList.add('hidden');
    }

    const btnSubmit = document.getElementById('keuangan-pos-btn-submit');
    if (btnSubmit) {
        if (metode === 'MIDTRANS') {
            btnSubmit.innerHTML = `<i class="fa-solid fa-credit-card mr-1.5"></i> Buka Pembayaran Online Midtrans`;
        } else {
            btnSubmit.innerHTML = `<i class="fa-solid fa-receipt mr-1.5"></i> Proses Pembayaran & Terbitkan Kuitansi`;
        }
    }

    calcKeuanganPOSTotal();
}
window.setKeuanganPOSMetode = setKeuanganPOSMetode;

function setKeuanganPOSQuickNominal(val) {
    const inputDiterima = document.getElementById('keuangan-pos-input-diterima');
    if (inputDiterima) {
        inputDiterima.value = val;
        calcKeuanganPOSTotal();
    }
}
window.setKeuanganPOSQuickNominal = setKeuanganPOSQuickNominal;

function setKeuanganPOSUangPas() {
    let subtotal = 0;
    Object.values(ASNKeuangan.pos.selectedTagihanMap).forEach(v => {
        subtotal += Number(v) || 0;
    });
    setKeuanganPOSQuickNominal(subtotal);
}
window.setKeuanganPOSUangPas = setKeuanganPOSUangPas;

/**
 * Eksekusi Pembayaran Kasir (Mendukung Tunai, Transfer Bank, QRIS, & Midtrans)
 */
async function submitKeuanganPOSPayment() {
    const st = ASNKeuangan.pos.selectedStudent;
    if (!st) {
        alert("Pilih santri terlebih dahulu.");
        return;
    }

    const items = [];
    Object.entries(ASNKeuangan.pos.selectedTagihanMap).forEach(([tId, bayarNom]) => {
        if (bayarNom > 0) {
            // Dapatkan detail pos tagihan jika ada
            const allTagihan = ASNKeuangan.data.tagihanList || [];
            const foundTagihan = allTagihan.find(t => String(t.tagihanId) === String(tId));
            const rawPosName = foundTagihan ? foundTagihan.namaPos : "Tagihan Pesantren";
            const periodeStr = foundTagihan ? (foundTagihan.periode || "") : "";
            const namaBulan = formatBulanPeriode(periodeStr);

            // Sisipkan bulan ke dalam nama rincian item (misal: "Syahriyah Pesantren (Oktober 2026)")
            let fullPosName = rawPosName;
            if (namaBulan && !fullPosName.toLowerCase().includes(namaBulan.toLowerCase())) {
                fullPosName = `${rawPosName} (${namaBulan})`;
            }

            items.push({
                tagihanId: tId,
                posName: fullPosName.substring(0, 50),
                namaPos: rawPosName,
                periode: periodeStr,
                bayarNominal: bayarNom
            });
        }
    });

    const topupNominal = Number(ASNKeuangan.pos.topupNominal) || 0;
    const topupNoteInp = document.getElementById('keuangan-pos-topup-catatan');
    const topupCatatan = (topupNoteInp && topupNoteInp.value.trim()) || "Setor Uang Saku & Tabungan via Loket Kasir POS";

    if (items.length === 0 && topupNominal <= 0) {
        alert("Pilih minimal 1 pos tagihan atau tentukan nominal setor uang saku.");
        return;
    }

    const btnSubmit = document.getElementById('keuangan-pos-btn-submit');
    const noteInput = document.getElementById('keuangan-pos-catatan');
    const catatan = noteInput ? noteInput.value.trim() : "";
    const isMidtrans = ASNKeuangan.pos.metodeBayar === 'MIDTRANS';

    try {
        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> ${isMidtrans ? 'Menghubungkan Midtrans...' : 'Memproses Pembayaran...'}`;
        }

        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";

        // ALUR KHUSUS MIDTRANS PAYMENT GATEWAY
        if (isMidtrans) {
            if (topupNominal > 0) {
                items.push({
                    tagihanId: "TOPUP_TABUNGAN",
                    posName: `Uang Saku & Tabungan (${st.name})`,
                    namaPos: "Uang Saku & Tabungan",
                    periode: "",
                    bayarNominal: topupNominal
                });
            }

            const snapPayload = {
                token: token,
                studentId: st.studentId,
                studentName: st.name,
                nis: st.nis || "",
                phone: st.phone || st.telepon || st.noHp || st.nomorWali || "",
                email: st.email || "wali@mubarokah.my.id",
                items: items
            };

            const snapRes = await apiPost("createMidtransSnapToken", snapPayload);

            if (snapRes && snapRes.success && snapRes.token) {
                if (typeof window.snap === 'undefined' && window.MubarokahLazy) {
                    try {
                        await window.MubarokahLazy.ensureMidtransSnap();
                    } catch (eSnap) {
                        console.error('[Keuangan] Gagal memuat Midtrans Snap on-demand:', eSnap);
                    }
                }
                if (typeof window.snap !== 'undefined' && typeof window.snap.pay === 'function') {
                    window.snap.pay(snapRes.token, {
                        onSuccess: function(result) {
                            console.log("[MIDTRANS SUCCESS]", result);
                            alert("✅ Pembayaran berhasil diselesaikan via Midtrans!\nTagihan lunas dan saldo uang saku santri otomatis bertambah.");
                            resetKeuanganPOS();
                            loadAdminKeuanganData(true);
                            if (typeof loadTabunganDashboardData === 'function') loadTabunganDashboardData(true);
                        },
                        onPending: function(result) {
                            console.log("[MIDTRANS PENDING]", result);
                            alert("⏳ Menunggu pembayaran dari wali santri. Tagihan dan saldo uang saku akan otomatis terproses saat transaksi sukses.");
                            resetKeuanganPOS();
                        },
                        onError: function(result) {
                            console.error("[MIDTRANS ERROR]", result);
                            alert("❌ Pembayaran Midtrans gagal atau dibatalkan.");
                        },
                        onClose: function() {
                            console.log("[MIDTRANS MODAL CLOSED]");
                        }
                    });
                } else if (snapRes.redirect_url) {
                    window.open(snapRes.redirect_url, '_blank');
                } else {
                    alert("Token pembayaran berhasil dibuat: " + snapRes.token);
                }
                return;
            } else {
                alert("Gagal memanggil Midtrans: " + ((snapRes && snapRes.message) || "Koneksi gateway gagal"));
                return;
            }
        }

        // ALUR STANDAR (TUNAI / TRANSFER / QRIS)
        let resTagihan = null;
        if (items.length > 0) {
            const payload = {
                token: token,
                studentId: st.studentId,
                studentName: st.name,
                nis: st.nis || "",
                metodeBayar: ASNKeuangan.pos.metodeBayar,
                catatan: catatan,
                items: items
            };
            resTagihan = await apiPost("bayarTagihan", payload);
        }

        let resTopup = null;
        if (topupNominal > 0) {
            resTopup = await apiPost("keuangan.topupTabungan", {
                token: token,
                studentId: st.studentId,
                nominalTopup: topupNominal,
                metodeBayar: ASNKeuangan.pos.metodeBayar,
                catatan: topupCatatan
            });
        }

        const tagihanOk = !items.length || (resTagihan && resTagihan.success);
        const topupOk = !topupNominal || (resTopup && resTopup.success);

        if (tagihanOk && topupOk) {
            if (resTagihan && resTagihan.kuitansi) {
                ASNKeuangan.lastKuitansi = resTagihan.kuitansi;
                openKuitansiModal(resTagihan.kuitansi);

                // Otomatis sinkronisasi status pembayaran tagihan ke Supabase
                if (window.MubarokahSupabase && typeof window.MubarokahSupabase.updateTagihanPaymentBatch === 'function' && Array.isArray(resTagihan.kuitansi.rincianItems)) {
                    const payUpdates = resTagihan.kuitansi.rincianItems.map(item => {
                        const existing = (ASNKeuangan.data.tagihanList || []).find(t => String(t.tagihanId) === String(item.tagihanId));
                        const curTerbayar = existing ? (Number(existing.nominalTerbayar) || 0) : 0;
                        const nomBayar = Number(item.nominalBayar) || 0;
                        return {
                            tagihanId: item.tagihanId,
                            nominalTerbayar: curTerbayar + nomBayar,
                            sisaTagihan: Number(item.sisaTagihan) || 0,
                            status: item.statusAkhir || (Number(item.sisaTagihan) <= 0 ? 'LUNAS' : 'SEBAGIAN')
                        };
                    });
                    window.MubarokahSupabase.updateTagihanPaymentBatch(payUpdates).catch(err => {
                        console.warn('[Keuangan] Supabase payment sync warning:', err);
                    });
                }
            }

            resetKeuanganPOS();
            loadAdminKeuanganData(true);
            if (typeof loadTabunganDashboardData === 'function') loadTabunganDashboardData(true);

            let msg = "✅ Transaksi kasir loket berhasil diproses.";
            if (items.length > 0 && topupNominal > 0) {
                msg = `✅ Pembayaran tagihan & setor uang saku ${formatRupiah(topupNominal)} berhasil diproses!`;
            } else if (topupNominal > 0) {
                msg = `✅ Setor uang saku santri sebesar ${formatRupiah(topupNominal)} berhasil!`;
            }

            if (typeof showToast === 'function') showToast(msg);
            else alert(msg);
        } else {
            const errMsg = (resTagihan && !resTagihan.success ? resTagihan.message : "") ||
                           (resTopup && !resTopup.success ? resTopup.message : "") ||
                           "Terjadi kesalahan sistem saat memproses loket kasir.";
            alert("Gagal memproses pembayaran: " + errMsg);
        }
    } catch (e) {
        alert("Terjadi kendala: " + e.message);
    } finally {
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = isMidtrans 
                ? `<i class="fa-solid fa-credit-card mr-1.5"></i> Buka Pembayaran Online Midtrans`
                : `<i class="fa-solid fa-receipt mr-1.5"></i> Proses Pembayaran & Terbitkan Kuitansi`;
        }
    }
}
window.submitKeuanganPOSPayment = submitKeuanganPOSPayment;

function resetKeuanganPOS() {
    ASNKeuangan.pos.selectedStudent = null;
    ASNKeuangan.pos.selectedTagihanIds.clear();
    ASNKeuangan.pos.selectedTagihanMap = {};
    ASNKeuangan.pos.metodeBayar = 'TUNAI';
    ASNKeuangan.pos.topupNominal = 0;
    ASNKeuangan.pos.topupCatatan = "";

    const cardEl = document.getElementById('keuangan-pos-student-card');
    const emptyEl = document.getElementById('keuangan-pos-empty-prompt');
    const searchInput = document.getElementById('keuangan-pos-search-input');
    const inputDiterima = document.getElementById('keuangan-pos-input-diterima');
    const noteInput = document.getElementById('keuangan-pos-catatan');

    // Reset Topup Card
    const topupCard = document.getElementById('keuangan-pos-topup-card');
    const topupToggle = document.getElementById('keuangan-pos-topup-toggle');
    const topupPanel = document.getElementById('keuangan-pos-topup-panel');
    const topupInp = document.getElementById('keuangan-pos-topup-nominal');
    const topupNote = document.getElementById('keuangan-pos-topup-catatan');
    if (topupCard) topupCard.classList.add('hidden');
    if (topupToggle) topupToggle.checked = false;
    if (topupPanel) topupPanel.classList.add('hidden');
    if (topupInp) topupInp.value = '';
    if (topupNote) topupNote.value = '';

    if (cardEl) cardEl.classList.add('hidden');
    if (emptyEl) emptyEl.classList.remove('hidden');
    if (searchInput) searchInput.value = '';
    if (inputDiterima) inputDiterima.value = '';
    if (noteInput) noteInput.value = '';

    const container = document.getElementById('keuangan-pos-tagihan-container');
    if (container) container.innerHTML = `<p class="text-xs text-slate-400 text-center py-6">Pilih santri terlebih dahulu untuk menampilkan tagihan.</p>`;

    const mobileBar = document.getElementById('keuangan-pos-mobile-bar');
    if (mobileBar) mobileBar.classList.add('hidden');

    calcKeuanganPOSTotal();
}
window.resetKeuanganPOS = resetKeuanganPOS;

/**
 * Helper mencari nomor telepon/WhatsApp wali santri secara otomatis
 */
function getStudentPhoneNumber(studentId, nis) {
    if (!studentId && !nis) return "";
    let phone = "";

    // 1. Dari data students di ASNKeuangan
    const list = ASNKeuangan.data.students || [];
    const st = list.find(s => (studentId && (s.studentId === studentId || s.id === studentId)) || (nis && s.nis === nis));
    if (st) {
        phone = st.parentPhone || st.phone || st.no_hp || st.telepon || st.whatsapp || st.wali_phone || st.kontak || "";
    }

    // 2. Dari adminStudentsData jika belum ketemu
    if (!phone && typeof window !== 'undefined' && Array.isArray(window.adminStudentsData)) {
        const ast = window.adminStudentsData.find(s => (studentId && (s.studentId === studentId || s.id === studentId)) || (nis && s.nis === nis));
        if (ast) {
            phone = ast.parentPhone || ast.phone || ast.no_hp || ast.telepon || ast.whatsapp || ast.wali_phone || ast.kontak || ast.no_wali || "";
        }
    }

    // 3. Dari Relasi Master Data Wali Santri (adminWaliData)
    if (!phone && typeof window !== 'undefined' && Array.isArray(window.adminWaliData)) {
        for (const w of window.adminWaliData) {
            if (Array.isArray(w.students) && w.students.some(s => (studentId && (s.studentId === studentId || s.studentUuid === studentId)) || (nis && s.nis === nis))) {
                if (w.phone) {
                    phone = w.phone;
                    break;
                }
            }
        }
    }

    return String(phone || "").trim();
}
window.getStudentPhoneNumber = getStudentPhoneNumber;

// ====================================================================
// SUB-MODUL 2: KUITANSI DIGITAL & WHATSAPP GATEWAY
// ====================================================================

/**
 * Format nama resmi lembaga untuk Kuitansi, Bukti Bayar & Laporan Resmi
 * Mencegah redundansi kata seperti "PPTQ Pondok Pesantren Roudlotul Mubarokah"
 * Menjadi standar "PPTQ Roudlotul Mubarokah"
 */
function getNamaLembagaKuitansi() {
    const profilState = window.APP_PROFIL_STATE || {};
    let raw = String(profilState.nama_pesantren || 'Roudlotul Mubarokah').trim();
    raw = raw.replace(/^PPTQ\s*/i, '')
             .replace(/^(Pondok\s+Pesantren|Pesantren)\s*/i, '')
             .trim();
    if (!raw) raw = 'Roudlotul Mubarokah';
    return 'PPTQ ' + raw;
}
window.getNamaLembagaKuitansi = getNamaLembagaKuitansi;

function openKuitansiModal(kuitansi) {
    ASNKeuangan.lastKuitansi = kuitansi;
    const modal = document.getElementById('modal-keuangan-kuitansi');
    if (!modal) return;

    const noEl = document.getElementById('kuitansi-no');
    const tglEl = document.getElementById('kuitansi-tanggal');
    const nameEl = document.getElementById('kuitansi-nama-santri');
    const nisEl = document.getElementById('kuitansi-nis');
    const totalEl = document.getElementById('kuitansi-total-bayar');
    const metodeEl = document.getElementById('kuitansi-metode');
    const kasirEl = document.getElementById('kuitansi-kasir');
    const rincianContainer = document.getElementById('kuitansi-rincian-list');
    const voidBanner = document.getElementById('kuitansi-void-banner');
    const statusTextEl = document.getElementById('kuitansi-status-text');
    const btnVoid = document.getElementById('btn-kuitansi-void');
    const btnWA = document.getElementById('btn-kuitansi-whatsapp');
    const kopNamaEl = document.getElementById('kuitansi-kop-nama');
    const kopAlamatEl = document.getElementById('kuitansi-kop-alamat');

    // Sinkronkan Nama & Alamat Pesantren Resmi pada Kop Kuitansi
    const namaPesantren = getNamaLembagaKuitansi();
    let alamatPesantren = (window.APP_PROFIL_STATE && window.APP_PROFIL_STATE.alamat_pesantren) || '';
    if (!alamatPesantren) {
        try {
            alamatPesantren = localStorage.getItem('mubarokah_alamat_pesantren') || '';
        } catch(e) {}
    }
    if (!alamatPesantren) {
        alamatPesantren = "Rimbukidul, RT 01 / RW 07, Rejosari, Karangawen, Demak, Jawa Tengah";
    }
    const subTitleEl = document.getElementById('kuitansi-header-subtitle');
    if (subTitleEl) subTitleEl.innerText = namaPesantren;
    if (kopNamaEl) kopNamaEl.innerText = namaPesantren;
    if (kopAlamatEl) kopAlamatEl.innerText = alamatPesantren;

    const isVoid = String(kuitansi.status || '').toUpperCase() === 'VOID' || 
                   String(kuitansi.catatan || '').includes('[VOID/BATAL]');

    if (voidBanner) {
        if (isVoid) voidBanner.classList.remove('hidden');
        else voidBanner.classList.add('hidden');
    }

    if (statusTextEl) {
        if (isVoid) {
            statusTextEl.innerText = "DIBATALKAN (VOID)";
            statusTextEl.className = "text-rose-600 font-bold uppercase";
        } else {
            statusTextEl.innerText = "LUNAS / DITERIMA";
            statusTextEl.className = "text-emerald-600 font-bold";
        }
    }

    // Role check untuk tombol Void
    const roleCheck = checkKeuanganRoleAccess();
    if (btnVoid) {
        if (isVoid || !roleCheck.isAllowed) {
            btnVoid.classList.add('hidden');
        } else {
            btnVoid.classList.remove('hidden');
        }
    }

    if (btnWA) {
        if (isVoid) {
            btnWA.classList.add('opacity-50', 'pointer-events-none');
            btnWA.title = "Tidak dapat mengirim kuitansi yang telah dibatalkan (VOID)";
        } else {
            btnWA.classList.remove('opacity-50', 'pointer-events-none');
            btnWA.title = "Kirim kuitansi ke WhatsApp Wali Santri";
        }
    }

    if (noEl) noEl.innerText = kuitansi.noKuitansi || '-';
    if (tglEl) tglEl.innerText = formatTglIndo(kuitansi.tanggalBayar);
    if (nameEl) nameEl.innerText = kuitansi.studentName || '-';
    if (nisEl) nisEl.innerText = kuitansi.nis || '-';
    
    if (totalEl) {
        if (isVoid) {
            totalEl.innerHTML = `<span class="line-through opacity-60 text-slate-400 mr-2">${formatRupiah(kuitansi.nominalTotal || 0)}</span> <span class="text-rose-600 font-black text-sm">BATAL</span>`;
        } else {
            totalEl.innerText = formatRupiah(kuitansi.nominalTotal || 0);
        }
    }

    if (metodeEl) metodeEl.innerText = kuitansi.metodeBayar || 'TUNAI';
    if (kasirEl) kasirEl.innerText = kuitansi.namaKasir || 'Bendahara Pesantren';

    if (rincianContainer) {
        let html = '';
        const items = kuitansi.rincianItems || [];
        items.forEach((item, idx) => {
            html += `
                <tr class="border-b border-slate-100 dark:border-[#253447] text-xs">
                    <td class="py-2 text-slate-400 text-center">${idx + 1}</td>
                    <td class="py-2 font-semibold text-slate-800 dark:text-slate-100">
                        ${escapeHtml(item.namaPos)}
                        <span class="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">${escapeHtml(formatBulanPeriode(item.periode) ? `Bulan ${formatBulanPeriode(item.periode)}` : (item.periode || ''))}</span>
                    </td>
                    <td class="py-2 text-right font-bold ${isVoid ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}">${formatRupiah(item.nominalBayar)}</td>
                </tr>
            `;
        });
        rincianContainer.innerHTML = html;
    }

    modal.classList.remove('hidden');
}
window.openKuitansiModal = openKuitansiModal;

function closeKuitansiModal() {
    const modal = document.getElementById('modal-keuangan-kuitansi');
    if (modal) modal.classList.add('hidden');
}
window.closeKuitansiModal = closeKuitansiModal;

function printKuitansi() {
    window.print();
}
window.printKuitansi = printKuitansi;

function handleKuitansiModalVoid() {
    const k = ASNKeuangan.lastKuitansi;
    if (!k || !k.transaksiId) {
        alert("Data transaksi kuitansi tidak valid.");
        return;
    }
    promptVoidKeuanganTransaksi(k.transaksiId, k.noKuitansi, k.nominalTotal);
}
window.handleKuitansiModalVoid = handleKuitansiModalVoid;

function shareKuitansiWhatsApp(kuitansiParam) {
    const k = kuitansiParam || ASNKeuangan.lastKuitansi;
    if (!k) return;

    const isVoid = String(k.status || '').toUpperCase() === 'VOID' || String(k.catatan || '').includes('[VOID/BATAL]');
    if (isVoid) {
        alert("Peringatan: Transaksi ini sudah dibatalkan (VOID) dan tidak dapat dikirim ke wali santri.");
        return;
    }

    // Ambil nomor HP wali santri secara otomatis
    let defaultPhone = k.parentPhone || k.phone || k.telepon || k.noHp || k.whatsapp || k.waliPhone || "";
    if (!defaultPhone) {
        defaultPhone = getStudentPhoneNumber(k.studentId, k.nis);
    }

    // Format tampilan awal (08... jika ada)
    if (defaultPhone.startsWith('62')) {
        defaultPhone = '0' + defaultPhone.substring(2);
    }

    let phoneInput = prompt(
        `Kirim Kuitansi WhatsApp ke Wali Santri: ${k.studentName}\n` +
        `Nomor HP otomatis terisi jika terdaftar di biodata santri:`,
        defaultPhone
    );
    if (!phoneInput) return;

    let phone = phoneInput.replace(/[^0-9]/g, '');
    if (phone.startsWith('0')) {
        phone = '62' + phone.substring(1);
    } else if (phone.startsWith('8')) {
        phone = '62' + phone;
    }

    if (phone.length < 9) {
        alert("Nomor telepon tidak valid. Pastikan format nomor benar.");
        return;
    }

    let itemsText = '';
    const items = k.rincianItems || [];
    items.forEach(it => {
        const bln = formatBulanPeriode(it.periode);
        const labelPeriode = bln ? ` (Bulan ${bln})` : (it.periode ? ` (${it.periode})` : '');
        itemsText += `• ${it.namaPos}${labelPeriode}: ${formatRupiah(it.nominalBayar)}\n`;
    });

    const namaLembaga = getNamaLembagaKuitansi();

    const msg = `*BUKTI PEMBAYARAN RESMI*\n*${namaLembaga.toUpperCase()}*\n----------------------------------------\n` +
        `Assalamu'alaikum Wr. Wb.\n` +
        `Yth. Wali Santri dari ananda *${k.studentName}* (NIS: ${k.nis || '-'}),\n\n` +
        `Alhamdulillah, telah kami terima pembayaran administrasi:\n` +
        `📄 *No. Kuitansi* : ${k.noKuitansi}\n` +
        `📅 *Tanggal*      : ${formatTglIndo(k.tanggalBayar)}\n` +
        `💳 *Metode*       : ${k.metodeBayar}\n` +
        `👤 *Penerima*     : ${k.namaKasir || 'Bendahara Pesantren'}\n\n` +
        `*Rincian Pos Pembayaran:*\n` +
        itemsText +
        `----------------------------------------\n` +
        `*TOTAL DITERIMA : ${formatRupiah(k.nominalTotal)} (LUNAS)*\n\n` +
        `Semoga membawa berkah bagi ananda dan keluarga. Jazakumullahu khairan katsiran atas amanah dan kerjasamanya.\n\n` +
        `Wassalamu'alaikum Wr. Wb.\n` +
        `_Bendahara ${namaLembaga}_`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
}
window.shareKuitansiWhatsApp = shareKuitansiWhatsApp;

// ====================================================================
// SUB-MODUL 3: DAFTAR TAGIHAN & GENERATE BULANAN
// ====================================================================

function normalizeYearMonthTagihan(val) {
    if (!val) return "";
    if (val instanceof Date) {
        const y = val.getFullYear();
        const m = String(val.getMonth() + 1).padStart(2, '0');
        return `${y}-${m}`;
    }
    const s = String(val).trim();
    // Dukung format Tahun Ajaran (contoh: "2026/2027" atau "2026-TAHUNAN")
    if (/^\d{4}\/\d{4}$/.test(s) || /^\d{4}-TAHUNAN$/i.test(s)) {
        return s;
    }
    const match = s.match(/^(\d{4})[-\/](\d{1,2})$/);
    if (match) {
        return `${match[1]}-${String(match[2]).padStart(2, '0')}`;
    }
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        return `${y}-${m}`;
    }
    return s;
}


function getTagihanKategori(t) {
    if (!t) return "BULANAN";
    // 1. Cek properti langsung
    const katDirect = String(t.kategori || t.category || t.tipePeriode || t.period_type || "").toUpperCase();
    if (katDirect === "TAHUNAN" || katDirect === "YEARLY") return "TAHUNAN";
    if (katDirect === "BULANAN" || katDirect === "MONTHLY") return "BULANAN";

    // 2. Cek tagihanId prefix
    const id = String(t.tagihanId || t.id || "").toUpperCase();
    if (id.startsWith("TGH-THN-") || id.includes("-THN-") || id.includes("TAHUNAN")) return "TAHUNAN";

    // 3. Cek format periode: jika "2026/2027" maka TAHUNAN, jika "2026-10" maka BULANAN
    const per = String(t.periode || "").trim();
    if (/^\d{4}\/\d{4}$/.test(per) || /^\d{4}-TAHUNAN$/i.test(per)) return "TAHUNAN";

    // 4. Cek referensi Master Tarif jika ada
    if (ASNKeuangan && ASNKeuangan.data && Array.isArray(ASNKeuangan.data.tarifList)) {
        const pId = String(t.posId || t.pos_id || t.tarifId || "").trim();
        const pName = String(t.namaPos || t.nama_pos || "").trim().toLowerCase();
        const trf = ASNKeuangan.data.tarifList.find(x => 
            (pId && (x.tarifId === pId || x.id === pId)) || 
            (pName && (x.namaPos || x.name || "").toLowerCase() === pName)
        );
        if (trf) {
            const trfKat = String(trf.kategori || trf.category || trf.tipePeriode || "").toUpperCase();
            if (trfKat === "TAHUNAN") return "TAHUNAN";
            if (trfKat === "BULANAN") return "BULANAN";
        }
    }

    // 5. Cek nama pos
    const name = String(t.namaPos || t.nama_pos || "").toLowerCase();
    if (name.includes("tahunan") || name.includes("daftar ulang") || name.includes("1 tahun") || name.includes("gedung")) {
        return "TAHUNAN";
    }

    return "BULANAN";
}
window.getTagihanKategori = getTagihanKategori;

function filterKeuanganTagihan() {
    const searchInput = document.getElementById('keuangan-tagihan-search');
    const filterKategori = document.getElementById('keuangan-tagihan-filter-kategori');
    const filterStatus = document.getElementById('keuangan-tagihan-filter-status');
    const filterProgram = document.getElementById('keuangan-tagihan-filter-program');
    const filterPeriode = document.getElementById('keuangan-tagihan-filter-periode');

    const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const stKategori = (filterKategori && filterKategori.value) ? filterKategori.value.trim().toUpperCase() : "ALL";
    const stStatus = (filterStatus && filterStatus.value) ? filterStatus.value.trim() : "ALL";
    const stProgram = (filterProgram && filterProgram.value) ? filterProgram.value.trim() : "ALL";
    const stPeriode = (filterPeriode && filterPeriode.value && filterPeriode.value.trim()) ? filterPeriode.value.trim() : "ALL";

    const all = ASNKeuangan.data.tagihanList || [];

    ASNKeuangan.filteredTagihan = all.filter(t => {
        // 0. Filter Kategori Tagihan (Bulanan vs Tahunan)
        if (stKategori && stKategori !== "ALL") {
            const curKat = getTagihanKategori(t);
            if (curKat !== stKategori) return false;
        }

        // 1. Pencarian Teks Bebas (Nama, Pos, Periode, Program)
        if (q) {
            const mName = (t.studentName || "").toLowerCase().includes(q);
            const mPos = (t.namaPos || "").toLowerCase().includes(q);
            const mPer = (t.periode || "").toLowerCase().includes(q);
            const mProg = (t.studentProgram || "").toLowerCase().includes(q);
            const mId = (t.studentId || "").toLowerCase().includes(q);
            if (!mName && !mPos && !mPer && !mProg && !mId) return false;
        }

        // 2. Filter Status Pembayaran
        if (stStatus && stStatus !== "ALL") {
            const curStatus = String(t.status || "").trim().toUpperCase();
            if (stStatus === "BELUM_BAYAR") {
                if (curStatus !== "BELUM_BAYAR" && curStatus !== "UNPAID") return false;
            } else if (stStatus === "SEBAGIAN") {
                if (curStatus !== "SEBAGIAN" && curStatus !== "PARTIAL") return false;
            } else if (stStatus === "LUNAS") {
                if (curStatus !== "LUNAS" && curStatus !== "PAID") return false;
            } else {
                if (curStatus !== stStatus) return false;
            }
        }

        // 3. Filter Program Santri (dengan Normalisasi Nama Program)
        if (stProgram && stProgram !== "ALL") {
            const curProg = String(t.studentProgram || "").toLowerCase().trim();
            const targetProg = stProgram.toLowerCase().trim();
            if (curProg && curProg !== targetProg) {
                const cleanCur = curProg.replace(/^pesantren\s+/i, '').trim();
                const cleanTarget = targetProg.replace(/^pesantren\s+/i, '').trim();
                if (cleanCur !== cleanTarget && !curProg.includes(targetProg) && !targetProg.includes(curProg)) {
                    return false;
                }
            }
        }

        // 4. Filter Periode Bulan (dengan Normalisasi Tanggal YYYY-MM)
        if (stPeriode && stPeriode !== "ALL") {
            const curPeriode = normalizeYearMonthTagihan(t.periode);
            const targetPeriode = normalizeYearMonthTagihan(stPeriode);
            if (curPeriode && targetPeriode && curPeriode !== targetPeriode) return false;
        }

        return true;
    });

    // Otomatis Tampilkan Semua: Jika hasil filter kosong padahal data tagihan ada di database,
    // dan user tidak sedang mengetik pencarian khusus, otomatis lepas filter periode agar data langsung tampil
    if (ASNKeuangan.filteredTagihan.length === 0 && all.length > 0 && !q && stStatus === "ALL" && stProgram === "ALL") {
        if (filterPeriode && filterPeriode.value) {
            filterPeriode.value = "";
            ASNKeuangan.filteredTagihan = all;
        }
    }

    renderKeuanganTagihanTable();
}
window.filterKeuanganTagihan = filterKeuanganTagihan;

/**
 * Reset Filter Tagihan ke Posisi Default (Semua)
 */
function resetKeuanganTagihanFilter() {
    const searchInput = document.getElementById('keuangan-tagihan-search');
    const filterStatus = document.getElementById('keuangan-tagihan-filter-status');
    const filterProgram = document.getElementById('keuangan-tagihan-filter-program');
    const filterPeriode = document.getElementById('keuangan-tagihan-filter-periode');

    const filterKategori = document.getElementById('keuangan-tagihan-filter-kategori');
    if (searchInput) searchInput.value = "";
    if (filterKategori) filterKategori.value = "ALL";
    if (filterStatus) filterStatus.value = "ALL";
    if (filterProgram) filterProgram.value = "ALL";
    if (filterPeriode) filterPeriode.value = "";

    filterKeuanganTagihan();
}
window.resetKeuanganTagihanFilter = resetKeuanganTagihanFilter;

function renderKeuanganTagihanTable() {
    const tbody = document.getElementById('keuangan-tagihan-table-body');
    const mobileList = document.getElementById('keuangan-tagihan-mobile-list');
    const emptyEl = document.getElementById('keuangan-tagihan-empty');
    const countEl = document.getElementById('keuangan-tagihan-count');

    const list = ASNKeuangan.filteredTagihan || [];

    if (countEl) countEl.innerText = `${list.length} Tagihan`;

    if (list.length === 0) {
        if (tbody) tbody.innerHTML = '';
        if (mobileList) mobileList.innerHTML = '';
        if (emptyEl) emptyEl.classList.remove('hidden');
        return;
    }

    if (emptyEl) emptyEl.classList.add('hidden');

    // Desktop
    let htmlDesktop = '';
    let htmlMobile = '';

    list.forEach((t, idx) => {
        const isLunas = t.status === "LUNAS";
        const isCicil = t.status === "SEBAGIAN";

        const badge = isLunas
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300"><i class="fa-solid fa-circle-check"></i> Lunas</span>`
            : isCicil
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300"><i class="fa-solid fa-clock-rotate-left"></i> Cicilan</span>`
            : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300"><i class="fa-solid fa-circle-exclamation"></i> Belum Lunas</span>`;

        const progBadge = t.studentProgram ? `<span class="inline-block px-1.5 py-0.5 text-[9px] font-bold rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/50"><i class="fa-solid fa-graduation-cap text-[8px] mr-1"></i>${escapeHtml(t.studentProgram)}</span>` : '';

        htmlDesktop += `
            <tr class="hover:bg-slate-50/80 dark:hover:bg-[#1a2636]/60 transition border-b border-slate-100 dark:border-[#202f42] text-xs">
                <td class="p-3 text-center text-slate-400 font-medium">${idx + 1}</td>
                <td class="p-3">
                    <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(t.studentName)}</div>
                    <div class="flex items-center gap-1.5 mt-0.5">
                        ${progBadge}
                        <span class="text-[10px] text-slate-400">ID: ${escapeHtml(t.studentId)}</span>
                    </div>
                </td>
                <td class="p-3">
                    <div class="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <span>${escapeHtml(t.namaPos)}</span>
                        ${getTagihanKategori(t) === 'TAHUNAN' 
                            ? '<span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">TAHUNAN</span>' 
                            : '<span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">BULANAN</span>'}
                    </div>
                    <div class="text-[10px] text-slate-400 font-medium">Periode: ${escapeHtml(t.periode)}</div>
                </td>
                <td class="p-3 font-semibold text-slate-800 dark:text-slate-200">${formatRupiah(t.nominalTagihan)}</td>
                <td class="p-3 font-bold text-emerald-600 dark:text-emerald-400">${formatRupiah(t.nominalTerbayar || 0)}</td>
                <td class="p-3 font-black text-rose-600 dark:text-rose-400">${formatRupiah(t.sisaTagihan)}</td>
                <td class="p-3 text-center">${badge}</td>
                <td class="p-3 text-right">
                    ${!isLunas ? `
                        <button type="button" onclick="selectKeuanganPOSStudent('${escapeHtml(t.studentId)}'); switchKeuanganTab('pos');"
                            class="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 dark:text-emerald-300 rounded-lg text-xs font-bold transition border border-emerald-200 dark:border-emerald-800">
                            <i class="fa-solid fa-cash-register mr-1"></i> Bayar di POS
                        </button>
                    ` : `
                        <span class="text-[10px] text-slate-400 font-semibold">Tuntas</span>
                    `}
                </td>
            </tr>
        `;

        htmlMobile += `
            <div class="p-3.5 bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] shadow-sm space-y-2">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="text-xs font-bold text-slate-800 dark:text-slate-100">${escapeHtml(t.studentName)}</div>
                        <div class="flex items-center gap-1.5 mt-0.5 mb-1">${progBadge}</div>
                        <div class="text-[10px] text-slate-400">${escapeHtml(t.namaPos)} • Periode: ${escapeHtml(t.periode)}</div>
                    </div>
                    ${badge}
                </div>
                <div class="grid grid-cols-3 gap-1 pt-1 border-t border-slate-100 dark:border-[#253447] text-center">
                    <div>
                        <span class="text-[9px] text-slate-400 block">Kewajiban</span>
                        <span class="text-xs font-bold text-slate-700 dark:text-slate-200">${formatRupiah(t.nominalTagihan)}</span>
                    </div>
                    <div>
                        <span class="text-[9px] text-slate-400 block">Masuk</span>
                        <span class="text-xs font-bold text-emerald-600">${formatRupiah(t.nominalTerbayar || 0)}</span>
                    </div>
                    <div>
                        <span class="text-[9px] text-slate-400 block">Sisa</span>
                        <span class="text-xs font-black text-rose-600">${formatRupiah(t.sisaTagihan)}</span>
                    </div>
                </div>
                ${!isLunas ? `
                    <div class="pt-1">
                        <button type="button" onclick="selectKeuanganPOSStudent('${escapeHtml(t.studentId)}'); switchKeuanganTab('pos');"
                            class="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-cash-register text-xs"></i> Buka di Kasir POS
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    });

    if (tbody) tbody.innerHTML = htmlDesktop;
    if (mobileList) mobileList.innerHTML = htmlMobile;
}
window.renderKeuanganTagihanTable = renderKeuanganTagihanTable;

// ====================================================================
// FITUR: MODAL TERBITKAN TAGIHAN MASSAL TERPADU (BULANAN & TAHUNAN)
// ====================================================================

let currentGenerateTagihanType = 'bulanan';

function switchGenerateTagihanType(type) {
    currentGenerateTagihanType = type;
    const btnBulanan = document.getElementById('tab-btn-gen-bulanan');
    const btnTahunan = document.getElementById('tab-btn-gen-tahunan');
    const panelBulanan = document.getElementById('panel-gen-tagihan-bulanan');
    const panelTahunan = document.getElementById('panel-gen-tagihan-tahunan');
    const iconWrapper = document.getElementById('modal-gen-icon-wrapper');
    const icon = document.getElementById('modal-gen-icon');
    const subtitle = document.getElementById('modal-gen-subtitle');

    if (type === 'tahunan') {
        if (btnTahunan) {
            btnTahunan.className = "flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-sm flex items-center justify-center gap-1.5";
        }
        if (btnBulanan) {
            btnBulanan.className = "flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center gap-1.5";
        }
        if (panelTahunan) panelTahunan.classList.remove('hidden');
        if (panelBulanan) panelBulanan.classList.add('hidden');
        if (iconWrapper) {
            iconWrapper.className = "w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center text-base shadow-sm transition-colors duration-300";
        }
        if (icon) {
            icon.className = "fa-solid fa-calendar-days";
        }
        if (subtitle) {
            subtitle.textContent = "Generate daftar ulang, infaq gedung & uang kegiatan tahunan santri";
        }
        populateYearlyTarifList();
    } else {
        if (btnBulanan) {
            btnBulanan.className = "flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition bg-emerald-600 text-white shadow-sm flex items-center justify-center gap-1.5";
        }
        if (btnTahunan) {
            btnTahunan.className = "flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center gap-1.5";
        }
        if (panelBulanan) panelBulanan.classList.remove('hidden');
        if (panelTahunan) panelTahunan.classList.add('hidden');
        if (iconWrapper) {
            iconWrapper.className = "w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-base shadow-sm transition-colors duration-300";
        }
        if (icon) {
            icon.className = "fa-solid fa-bolt";
        }
        if (subtitle) {
            subtitle.textContent = "Generate tagihan SPP & syahriah bulanan santri serentak";
        }
    }
}
window.switchGenerateTagihanType = switchGenerateTagihanType;

function populateYearlyTarifList() {
    const selectProgram = document.getElementById('generate-tagihan-tahunan-program');
    const posListContainer = document.getElementById('generate-tagihan-tahunan-pos-list');

    // Populate Program Dropdown
    if (selectProgram && selectProgram.options.length <= 1) {
        selectProgram.innerHTML = '<option value="SEMUA">Semua Program Santri</option>';
        const programs = (ASNKeuangan.data && Array.isArray(ASNKeuangan.data.programs)) 
            ? ASNKeuangan.data.programs 
            : ['Tahfidz Al-Qur\'an', 'TPQ Yanbu\'a', 'Madrasah Diniyah', 'Pesantren Reguler Putra Putri', 'Pesantren Tahfidz Dewasa', 'MA Tahfidz', 'Pesantren Tahfidz Anak'];
        programs.forEach(p => {
            const pName = typeof p === 'string' ? p : (p.name || p.nama || '');
            if (pName) {
                selectProgram.innerHTML += `<option value="${escapeHtml(pName)}">${escapeHtml(pName)}</option>`;
            }
        });
    }

    // Populate Pos Tarif Tahunan Checkboxes
    if (posListContainer) {
        const allTarifs = (ASNKeuangan.data && Array.isArray(ASNKeuangan.data.tarifList)) ? ASNKeuangan.data.tarifList : [];
        const yearlyTarifs = allTarifs.filter(t => {
            const kat = String(t.kategori || t.category || '').toUpperCase();
            const tip = String(t.tipePeriode || t.period_type || '').toUpperCase();
            const isActive = t.isActive !== false && t.is_active !== false;
            return isActive && (kat === 'TAHUNAN' || tip === 'TAHUNAN');
        });

        if (yearlyTarifs.length === 0) {
            posListContainer.innerHTML = `
                <div class="p-3 text-center text-xs text-amber-700 dark:text-amber-300">
                    <i class="fa-solid fa-triangle-exclamation mb-1 block text-base"></i>
                    Belum ada pos tarif dengan kategori <strong>TAHUNAN</strong>.<br>
                    <span class="text-[10px] text-slate-400">Silakan tambahkan pos tarif Tahunan (misal: Daftar Ulang, Uang Kegiatan) di Master Pos & Tarif.</span>
                </div>
            `;
        } else {
            posListContainer.innerHTML = yearlyTarifs.map((t) => `
                <label class="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-[#1c2836] hover:bg-amber-50/50 dark:hover:bg-amber-950/20 border border-slate-100 dark:border-[#2c3d52] cursor-pointer transition">
                    <div class="flex items-center gap-2">
                        <input type="checkbox" name="yearly-tarif-pos" value="${escapeHtml(t.tarifId || t.id)}" checked
                            class="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500">
                        <div>
                            <span class="font-bold text-slate-700 dark:text-slate-200 text-xs">${escapeHtml(t.namaPos || t.name)}</span>
                            <span class="text-[10px] text-slate-400 block">${escapeHtml(t.program || 'Semua Program')}</span>
                        </div>
                    </div>
                    <span class="font-bold text-amber-600 dark:text-amber-400 text-xs">${formatRupiah(t.nominalDefault || t.amount || 0)}</span>
                </label>
            `).join('');
        }
    }
}

function openGenerateBulkTagihanModal(defaultType = 'bulanan') {
    const modal = document.getElementById('modal-keuangan-generate-tagihan');
    if (!modal) return;

    const now = new Date();
    const yr = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const mo = String(curMonth).padStart(2, "0");

    // Init form Bulanan
    const inputPeriode = document.getElementById('generate-tagihan-periode');
    const inputDueDate = document.getElementById('generate-tagihan-due-date');
    if (inputPeriode) inputPeriode.value = `${yr}-${mo}`;
    if (inputDueDate) inputDueDate.value = `${yr}-${mo}-10`;

    // Init form Tahunan
    const inputTahunanPeriode = document.getElementById('generate-tagihan-tahunan-periode');
    const inputTahunanDueDate = document.getElementById('generate-tagihan-tahunan-due-date');
    const defaultTA = curMonth >= 6 ? `${yr}/${yr + 1}` : `${yr - 1}/${yr}`;
    if (inputTahunanPeriode) inputTahunanPeriode.value = defaultTA;
    if (inputTahunanDueDate) {
        inputTahunanDueDate.value = `${yr}-08-31`;
    }

    switchGenerateTagihanType(defaultType);
    modal.classList.remove('hidden');
}
window.openGenerateBulkTagihanModal = openGenerateBulkTagihanModal;

function closeGenerateBulkTagihanModal() {
    const modal = document.getElementById('modal-keuangan-generate-tagihan');
    if (modal) modal.classList.add('hidden');
}
window.closeGenerateBulkTagihanModal = closeGenerateBulkTagihanModal;

// Alias untuk kompatibilitas
window.openGenerateBulkYearlyTagihanModal = function() {
    openGenerateBulkTagihanModal('tahunan');
};
window.closeGenerateBulkYearlyTagihanModal = closeGenerateBulkTagihanModal;

function toggleSelectAllYearlyTarifPos() {
    const checkboxes = document.querySelectorAll('input[name="yearly-tarif-pos"]');
    if (!checkboxes || checkboxes.length === 0) return;
    const allChecked = Array.from(checkboxes).every(cb => cb.checked);
    checkboxes.forEach(cb => cb.checked = !allChecked);
}
window.toggleSelectAllYearlyTarifPos = toggleSelectAllYearlyTarifPos;

async function submitGenerateBulkTagihan() {
    const inputPeriode = document.getElementById('generate-tagihan-periode');
    const inputDueDate = document.getElementById('generate-tagihan-due-date');
    const btn = document.getElementById('btn-submit-generate-tagihan');

    const periode = inputPeriode ? inputPeriode.value.trim() : "";
    const dueDate = inputDueDate ? inputDueDate.value.trim() : "";

    if (!periode) {
        alert("Pilih periode tagihan bulanan (contoh: 2026-10).");
        return;
    }

    try {
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Menerbitkan Tagihan...`;
        }

        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("generateBulkMonthlyBills", {
            token: token,
            periode: periode,
            dueDate: dueDate
        });

        if (res && (res.success || res.status === "success")) {
            // Otomatis sinkronisasi tagihan bulanan baru ke Supabase
            if (window.MubarokahSupabase && typeof window.MubarokahSupabase.saveTagihanBatch === 'function') {
                const itemsToSync = Array.isArray(res.generatedItems) && res.generatedItems.length > 0 ? res.generatedItems : [];
                if (itemsToSync.length > 0) {
                    window.MubarokahSupabase.saveTagihanBatch(itemsToSync).catch(err => {
                        console.warn('[Keuangan] Supabase sync warning:', err);
                    });
                }
            }
            closeGenerateBulkTagihanModal();
            loadAdminKeuanganData(true);
            if (typeof showToast === 'function') {
                showToast(`✅ ${res.message || "Tagihan bulanan berhasil diterbitkan."}`);
            } else {
                alert(res.message || "Tagihan bulanan berhasil diterbitkan.");
            }
        } else {
            alert("Gagal menerbitkan tagihan: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        alert("Error: " + e.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-bolt mr-1.5"></i> Terbitkan Tagihan Bulanan`;
        }
    }
}
window.submitGenerateBulkTagihan = submitGenerateBulkTagihan;

async function submitGenerateBulkYearlyTagihan() {
    const inputPeriode = document.getElementById('generate-tagihan-tahunan-periode');
    const inputDueDate = document.getElementById('generate-tagihan-tahunan-due-date');
    const selectProgram = document.getElementById('generate-tagihan-tahunan-program');
    const selectTarget = document.getElementById('generate-tagihan-tahunan-target');
    const btn = document.getElementById('btn-submit-generate-tagihan-tahunan');

    const tahunAjaran = inputPeriode ? inputPeriode.value.trim() : "";
    const dueDate = inputDueDate ? inputDueDate.value.trim() : "";
    const programFilter = selectProgram ? selectProgram.value.trim() : "SEMUA";
    const targetFilter = selectTarget ? selectTarget.value.trim() : "SEMUA";

    if (!tahunAjaran) {
        alert("Tahun Ajaran / Periode Tahunan wajib diisi (contoh: 2026/2027).");
        return;
    }

    const selectedPosCheckboxes = document.querySelectorAll('input[name="yearly-tarif-pos"]:checked');
    const posIds = Array.from(selectedPosCheckboxes).map(cb => cb.value.trim());

    if (posIds.length === 0) {
        alert("Pilih minimal 1 pos tarif tahunan yang akan diterbitkan.");
        return;
    }

    try {
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Menerbitkan Tagihan Tahunan...`;
        }

        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        let res = null;

        try {
            res = await apiPost("generateBulkYearlyBills", {
                token: token,
                tahunAjaran: tahunAjaran,
                periode: tahunAjaran,
                dueDate: dueDate,
                posIds: posIds,
                programFilter: programFilter,
                targetFilter: targetFilter
            });
        } catch (apiErr) {
            console.warn("[Keuangan] apiPost generateBulkYearlyBills error, activating fallback:", apiErr);
        }

        // Jika backend merespon "Action tidak dikenal" (karena web app script belum di-deploy ulang)
        const errMsg = String((res && res.message) || "");
        if (!res || !res.success || res.status !== "success" || errMsg.includes("Action tidak dikenal") || errMsg.includes("tidak dikenal")) {
            console.log("[Keuangan] Mengaktifkan client-side smart generation untuk tagihan tahunan...");
            res = await generateBulkYearlyBillsClientSide({
                tahunAjaran,
                dueDate,
                programFilter,
                targetFilter,
                posIds
            });
        }

        if (res && (res.success || res.status === "success")) {
            // Otomatis sinkronisasi tagihan tahunan baru ke Supabase
            if (window.MubarokahSupabase && typeof window.MubarokahSupabase.saveTagihanBatch === 'function') {
                const itemsToSync = Array.isArray(res.generatedItems) && res.generatedItems.length > 0 ? res.generatedItems : [];
                if (itemsToSync.length > 0) {
                    window.MubarokahSupabase.saveTagihanBatch(itemsToSync).catch(err => {
                        console.warn('[Keuangan] Supabase sync warning:', err);
                    });
                }
            }
            closeGenerateBulkTagihanModal();
            filterKeuanganTagihan();
            renderKeuanganSummaryCards();
            if (typeof showToast === 'function') {
                showToast(`✅ ${res.message || "Tagihan tahunan berhasil diterbitkan."}`);
            } else {
                alert(res.message || "Tagihan tahunan berhasil diterbitkan.");
            }
        } else {
            alert("Gagal menerbitkan tagihan tahunan: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        alert("Error: " + e.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-calendar-check mr-1.5"></i> Terbitkan Tagihan Tahunan`;
        }
    }
}
window.submitGenerateBulkYearlyTagihan = submitGenerateBulkYearlyTagihan;


// ====================================================================
// SMART CLIENT-SIDE GENERATOR TAGIHAN TAHUNAN (SUPABASE + CACHE)
// ====================================================================
async function generateBulkYearlyBillsClientSide({ tahunAjaran, dueDate, programFilter, targetFilter, posIds }) {
    if (!ASNKeuangan.data) ASNKeuangan.data = {};
    if (!Array.isArray(ASNKeuangan.data.tagihanList)) ASNKeuangan.data.tagihanList = [];

    const allTarifs = Array.isArray(ASNKeuangan.data.tarifList) ? ASNKeuangan.data.tarifList : [];
    const activeTarifs = allTarifs.filter(t => {
        const tId = String(t.tarifId || t.id).trim();
        const isAct = t.isActive !== false && t.is_active !== false;
        const kat = String(t.kategori || t.category || '').toUpperCase();
        const tip = String(t.tipePeriode || t.period_type || '').toUpperCase();
        const isTahunan = (kat === 'TAHUNAN' || tip === 'TAHUNAN');
        const isSelected = posIds.length > 0 ? posIds.includes(tId) : isTahunan;
        return tId && isAct && isSelected;
    });

    if (activeTarifs.length === 0) {
        throw new Error("Tidak ada pos tarif tahunan aktif yang dipilih.");
    }

    const allStudents = (Array.isArray(ASNKeuangan.data.students) && ASNKeuangan.data.students.length > 0)
        ? ASNKeuangan.data.students
        : (window.adminStudentsData || []);

    const activeStudents = allStudents.filter(st => {
        const status = String(st.status || 'AKTIF').toUpperCase();
        if (!['AKTIF', 'ACTIVE', ''].includes(status)) return false;
        const stProg = String(st.program || 'Tahfidz').trim();
        if (programFilter !== 'SEMUA' && stProg.toLowerCase() !== programFilter.toLowerCase()) {
            return false;
        }
        return true;
    });

    if (activeStudents.length === 0) {
        throw new Error("Tidak ada data santri aktif yang sesuai kriteria program.");
    }

    // Set existing keys
    const existingKeys = new Set(
        ASNKeuangan.data.tagihanList.map(t => `${t.studentId || t.raw_student_id}_${t.posId || t.pos_id || t.tarifId}_${t.periode}`)
    );

    const cleanThn = tahunAjaran.replace(/[^a-zA-Z0-9]/g, "");
    const newItems = [];
    const nowIso = new Date().toISOString();

    activeStudents.forEach(st => {
        activeTarifs.forEach(trf => {
            const trfProg = String(trf.program || 'SEMUA').trim();
            const stProg = String(st.program || '').trim();
            const isAll = (trfProg === 'SEMUA' || trfProg.toUpperCase() === 'SEMUA SANTRI' || trfProg.toUpperCase() === 'SEMUA PROGRAM' || trfProg === '');

            if (!isAll) {
                const matchExact = (stProg.toLowerCase() === trfProg.toLowerCase());
                const matchIncludes = (stProg.toLowerCase().includes(trfProg.toLowerCase()) || trfProg.toLowerCase().includes(stProg.toLowerCase()));
                if (!matchExact && !matchIncludes) return;
            }

            const sId = st.studentId || st.id;
            const tId = trf.tarifId || trf.id;
            const key = `${sId}_${tId}_${tahunAjaran}`;

            if (!existingKeys.has(key)) {
                const tagihanId = `TGH-THN-${cleanThn}-${sId}-${tId}`;
                const nominal = Number(trf.nominalDefault || trf.nominal || trf.amount || 0);

                const item = {
                    tagihanId: tagihanId,
                    studentId: sId,
                    studentName: st.name || st.nama,
                    posId: tId,
                    namaPos: trf.namaPos || trf.name,
                    periode: tahunAjaran,
                    kategori: 'TAHUNAN',
                    nominalTagihan: nominal,
                    nominalTerbayar: 0,
                    sisaTagihan: nominal,
                    status: 'BELUM_BAYAR',
                    dueDate: dueDate || '',
                    createdAt: nowIso
                };

                newItems.push(item);
                existingKeys.add(key);
            }
        });
    });

    if (newItems.length === 0) {
        return {
            status: "success",
            success: true,
            countGenerated: 0,
            message: `Seluruh santri terpilih sudah memiliki tagihan tahunan untuk periode ${tahunAjaran} (tidak ada tagihan baru yang diduplikasi).`
        };
    }

    // Tambahkan ke tagihanList lokal
    ASNKeuangan.data.tagihanList.unshift(...newItems);

    // Simpan ke Cache
    try {
        sessionStorage.setItem('mubarokah_keuangan_dashboard_cache', JSON.stringify(ASNKeuangan.data));
        localStorage.setItem('mubarokah_keuangan_dashboard_cache', JSON.stringify(ASNKeuangan.data));
    } catch (e) {}

    // Simpan ke Supabase PostgreSQL jika aktif
    if (window.MubarokahSupabase && typeof window.MubarokahSupabase.saveTagihanBatch === 'function') {
        window.MubarokahSupabase.saveTagihanBatch(newItems).catch(err => {
            console.warn('[Keuangan] Gagal sinkronisasi tagihan ke Supabase:', err);
        });
    }

    return {
        status: "success",
        success: true,
        countGenerated: newItems.length,
        message: `Berhasil menerbitkan ${newItems.length} item tagihan tahunan untuk Tahun Ajaran ${tahunAjaran}.`
    };
}
window.generateBulkYearlyBillsClientSide = generateBulkYearlyBillsClientSide;


