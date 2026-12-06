// ====================================================================
// SUB-MODUL 4: RIWAYAT TRANSAKSI / BUKU KAS
// ====================================================================

/**
 * Prompt dan eksekusi Void / Pembatalan Transaksi Kasir
 */
async function promptVoidKeuanganTransaksi(transaksiId, noKuitansi, nominalTotal) {
    const roleCheck = checkKeuanganRoleAccess();
    if (!roleCheck.isAllowed) {
        alert("Akses ditolak: Hanya Super Admin, Admin, atau Bendahara yang diizinkan membatalkan transaksi.");
        return;
    }

    const alasan = prompt(
        `⚠️ KONFIRMASI PEMBATALAN TRANSAKSI (VOID KASIR)\n\n` +
        `• No. Kuitansi : ${noKuitansi || '-'}\n` +
        `• Nominal      : ${formatRupiah(nominalTotal)}\n\n` +
        `PERHATIAN:\n` +
        `1. Sisa tagihan santri akan otomatis dipulihkan/dikembalikan seperti sebelum bayar.\n` +
        `2. Total kas masuk di laporan akan dikurangi.\n` +
        `3. Transaksi ini akan ditandai permanen sebagai VOID di audit log.\n\n` +
        `Silakan ketik alasan pembatalan (wajib, min. 3 karakter):`
    );

    if (alasan === null) return; // User batalkan prompt
    const trimmedAlasan = alasan.trim();
    if (!trimmedAlasan || trimmedAlasan.length < 3) {
        alert("Pembatalan gagal: Alasan pembatalan wajib diisi minimal 3 karakter untuk audit trail pembukuan.");
        return;
    }

    if (!confirm(`Apakah Anda benar-benar yakin ingin membatalkan (VOID) kuitansi ${noKuitansi || transaksiId}? Tindakan ini bersifat permanen!`)) {
        return;
    }

    try {
        if (typeof showToast === 'function') showToast("⏳ Memproses pembatalan transaksi (VOID)...");
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.batalTransaksi", {
            token: token,
            transaksiId: transaksiId,
            alasan: trimmedAlasan
        });

        if (res && res.success) {
            closeKuitansiModal();
            if (typeof showToast === 'function') {
                showToast(`✅ ${res.message || "Transaksi berhasil dibatalkan (VOID)."}`);
            } else {
                alert(res.message || "Transaksi berhasil dibatalkan (VOID).");
            }
            // Muat ulang data dashboard kasir & tagihan
            await loadAdminKeuanganData(true);
        } else {
            alert("Gagal membatalkan transaksi: " + ((res && res.message) || "Terjadi kesalahan sistem."));
        }
    } catch (e) {
        alert("Error pembatalan transaksi: " + e.message);
    }
}
window.promptVoidKeuanganTransaksi = promptVoidKeuanganTransaksi;

function renderKeuanganTransaksiTable() {
    const tbody = document.getElementById('keuangan-transaksi-table-body');
    const mobileList = document.getElementById('keuangan-transaksi-mobile-list');
    const list = ASNKeuangan.data.recentTransactions || [];

    if (!tbody && !mobileList) return;

    if (list.length === 0) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">Belum ada riwayat transaksi pembayaran.</td></tr>`;
        if (mobileList) mobileList.innerHTML = `<div class="p-6 text-center bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] text-xs text-slate-400"><i class="fa-solid fa-receipt text-2xl text-slate-300 dark:text-slate-600 block mb-1.5"></i>Belum ada riwayat transaksi pembayaran kasir.</div>`;
        return;
    }

    let htmlDesktop = '';
    let htmlMobile = '';

    list.forEach((trx, idx) => {
        const isVoid = String(trx.status || '').toUpperCase() === 'VOID' || String(trx.catatan || '').includes('[VOID/BATAL]');
        const statusBadge = isVoid
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300" title="${escapeHtml(trx.catatan || 'VOID')}"><i class="fa-solid fa-ban text-[9px]"></i> VOID</span>`
            : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300"><i class="fa-solid fa-circle-check text-[9px]"></i> Berhasil</span>`;

        const nomDisplay = isVoid
            ? `<span class="line-through text-slate-400 font-semibold">${formatRupiah(trx.nominalTotal)}</span>`
            : `<span class="font-black text-slate-800 dark:text-slate-100">${formatRupiah(trx.nominalTotal)}</span>`;

        const jsonStr = escapeHtml(JSON.stringify(trx));

        htmlDesktop += `
            <tr class="hover:bg-slate-50/80 dark:hover:bg-[#1a2636]/60 transition border-b border-slate-100 dark:border-[#202f42] text-xs ${isVoid ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''}">
                <td class="p-3 text-center text-slate-400 font-medium">${idx + 1}</td>
                <td class="p-3 font-mono font-bold ${isVoid ? 'text-slate-400 line-through' : 'text-emerald-700 dark:text-emerald-400'}">${escapeHtml(trx.noKuitansi)}</td>
                <td class="p-3 text-slate-500">${formatTglIndo(trx.tanggalBayar)}</td>
                <td class="p-3 font-bold text-slate-800 dark:text-slate-100">${escapeHtml(trx.studentName)}</td>
                <td class="p-3">${nomDisplay}</td>
                <td class="p-3">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-[#1c2836] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#253447]">
                        ${escapeHtml(trx.metodeBayar)}
                    </span>
                </td>
                <td class="p-3 text-center">${statusBadge}</td>
                <td class="p-3 text-right space-x-1">
                    <button type="button" onclick="openKuitansiModal(${jsonStr})"
                        class="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#1c2836] transition" title="Lihat Kuitansi">
                        <i class="fa-solid fa-receipt text-xs text-emerald-600"></i>
                    </button>
                    ${!isVoid ? `
                        <button type="button" onclick="promptVoidKeuanganTransaksi('${escapeHtml(trx.transaksiId)}', '${escapeHtml(trx.noKuitansi)}', ${Number(trx.nominalTotal) || 0})"
                            class="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition" title="Batalkan Transaksi (VOID)">
                            <i class="fa-solid fa-ban text-xs"></i>
                        </button>
                    ` : ''}
                </td>
            </tr>
        `;

        htmlMobile += `
            <div class="p-3.5 bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] shadow-xs space-y-2.5 ${isVoid ? 'border-rose-200/80 bg-rose-50/10' : ''}">
                <div class="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-[#202f42] pb-2">
                    <div class="flex items-center space-x-2">
                        <div class="w-7 h-7 rounded-lg ${isVoid ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600' : 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600'} flex items-center justify-center text-xs">
                            <i class="fa-solid ${isVoid ? 'fa-ban' : 'fa-receipt'}"></i>
                        </div>
                        <span class="font-mono text-xs font-bold ${isVoid ? 'text-slate-400 line-through' : 'text-emerald-700 dark:text-emerald-400'}">${escapeHtml(trx.noKuitansi)}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        ${statusBadge}
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-[#1c2836] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#253447]">
                            ${escapeHtml(trx.metodeBayar)}
                        </span>
                    </div>
                </div>
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="text-xs font-bold text-slate-800 dark:text-slate-100">${escapeHtml(trx.studentName)}</div>
                        <div class="text-[10px] text-slate-400 mt-0.5">${formatTglIndo(trx.tanggalBayar)}</div>
                    </div>
                    <div class="text-right">
                        <div class="text-sm font-black ${isVoid ? 'text-slate-400 line-through' : 'text-emerald-600 dark:text-emerald-400'}">${formatRupiah(trx.nominalTotal)}</div>
                        <span class="text-[9px] text-slate-400">${isVoid ? 'Dibatalkan (VOID)' : 'Total Diterima'}</span>
                    </div>
                </div>
                <div class="pt-1 flex items-center gap-2">
                    <button type="button" onclick="openKuitansiModal(${jsonStr})"
                        class="flex-1 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 dark:text-emerald-300 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border border-emerald-200 dark:border-emerald-800">
                        <i class="fa-solid fa-receipt text-xs"></i>
                        <span>Buka Kuitansi</span>
                    </button>
                    ${!isVoid ? `
                        <button type="button" onclick="shareKuitansiWhatsApp(${jsonStr})"
                            class="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1" title="Kirim ke WhatsApp">
                            <i class="fa-brands fa-whatsapp text-sm"></i>
                        </button>
                        <button type="button" onclick="promptVoidKeuanganTransaksi('${escapeHtml(trx.transaksiId)}', '${escapeHtml(trx.noKuitansi)}', ${Number(trx.nominalTotal) || 0})"
                            class="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 border border-rose-200 dark:border-rose-900/40" title="Batalkan Transaksi (VOID)">
                            <i class="fa-solid fa-ban text-xs"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    });

    if (tbody) tbody.innerHTML = htmlDesktop;
    if (mobileList) mobileList.innerHTML = htmlMobile;
}
window.renderKeuanganTransaksiTable = renderKeuanganTransaksiTable;

// ====================================================================
// PROGRAM PESANTREN SYNC (SHEET "Programs" KOLOM B: name)
// ====================================================================

function getKeuanganProgramsList() {
    const list = new Set();

    // 1. Dari respons backend getKeuanganDashboard (Sheet Programs resmi)
    if (Array.isArray(ASNKeuangan.data.programs)) {
        ASNKeuangan.data.programs.forEach(p => {
            const name = typeof p === 'string' ? p : (p && (p.name || p.title));
            if (name && name.trim()) list.add(name.trim());
        });
    }

    // 2. Dari adminProgramData (jika sudah di-load di admin.js)
    if (typeof adminProgramData !== 'undefined' && Array.isArray(adminProgramData)) {
        adminProgramData.forEach(p => {
            const name = (p && (p.name || p.title)) ? String(p.name || p.title).trim() : "";
            if (name) list.add(name);
        });
    }

    // 3. Dari localStorage mubarokah_programs_cache_v3
    try {
        const cachedRaw = localStorage.getItem('mubarokah_programs_cache_v3') || localStorage.getItem('mubarokah_programs_cache_v2');
        if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            if (Array.isArray(cached)) {
                cached.forEach(p => {
                    const name = (p && (p.name || p.title)) ? String(p.name || p.title).trim() : "";
                    if (name) list.add(name);
                });
            }
        }
    } catch (e) {}

    // 4. Dari data santri yang sedang aktif di keuangan
    if (Array.isArray(ASNKeuangan.data.students)) {
        ASNKeuangan.data.students.forEach(s => {
            if (s && s.program && s.program.trim() && s.program !== "Tahfidz") {
                list.add(s.program.trim());
            }
        });
    }

    // 5. Fallback resmi jika belum ada cache
    if (list.size === 0) {
        list.add("Pesantren Tahfidz Dewasa");
        list.add("Pesantren Reguler Putra Putri");
        list.add("Pesantren Tahfidz Anak");
        list.add("MA Tahfidz");
    }

    return Array.from(list);
}
window.getKeuanganProgramsList = getKeuanganProgramsList;

function populateKeuanganTarifProgramDropdown(selectedProg = "") {
    const selectEl = document.getElementById('tarif-input-program');
    if (!selectEl) return;

    const progList = getKeuanganProgramsList();
    const selVal = selectedProg ? selectedProg.trim() : "SEMUA";

    let html = `<option value="SEMUA"${selVal === 'SEMUA' || selVal.toLowerCase() === 'semua santri' ? ' selected' : ''}>Semua Santri / Program</option>`;
    progList.forEach(prog => {
        const isSel = (selVal.toLowerCase() === prog.toLowerCase());
        html += `<option value="${escapeHtml(prog)}"${isSel ? ' selected' : ''}>Khusus ${escapeHtml(prog)}</option>`;
    });

    selectEl.innerHTML = html;
    selectEl.value = selVal;
}
window.populateKeuanganTarifProgramDropdown = populateKeuanganTarifProgramDropdown;

function populateKeuanganTagihanProgramFilter() {
    const filterEl = document.getElementById('keuangan-tagihan-filter-program');
    if (!filterEl) return;

    const curVal = filterEl.value || "ALL";
    const progList = getKeuanganProgramsList();

    let html = `<option value="ALL">Semua Program</option>`;
    progList.forEach(prog => {
        html += `<option value="${escapeHtml(prog)}"${curVal === prog ? ' selected' : ''}>${escapeHtml(prog)}</option>`;
    });

    filterEl.innerHTML = html;
    if (curVal !== "ALL") filterEl.value = curVal;
}
window.populateKeuanganTagihanProgramFilter = populateKeuanganTagihanProgramFilter;

// ====================================================================
// SUB-MODUL 5: MASTER POS & TARIF BIAYA
// ====================================================================

function renderKeuanganTarifTable() {
    const tbody = document.getElementById('keuangan-tarif-table-body');
    const mobileList = document.getElementById('keuangan-tarif-mobile-list');
    const list = ASNKeuangan.data.tarifList || [];

    if (!tbody && !mobileList) return;

    if (list.length === 0) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Belum ada master tarif biaya terdaftar.</td></tr>`;
        if (mobileList) mobileList.innerHTML = `<div class="p-6 text-center bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] text-xs text-slate-400"><i class="fa-solid fa-tags text-2xl text-slate-300 dark:text-slate-600 block mb-1.5"></i>Belum ada master tarif biaya terdaftar.</div>`;
        return;
    }

    let htmlDesktop = '';
    let htmlMobile = '';

    list.forEach((trf, idx) => {
        const isAllProg = (!trf.program || trf.program === 'SEMUA' || trf.program.toUpperCase() === 'SEMUA SANTRI' || trf.program.toUpperCase() === 'SEMUA PROGRAM');
        const progBadge = isAllProg
            ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 dark:bg-[#1c2836] dark:text-slate-300">Semua Program</span>`
            : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 inline-flex items-center gap-1">
                <i class="fa-solid fa-graduation-cap text-[9px]"></i> ${escapeHtml(trf.program)}
               </span>`;

        htmlDesktop += `
            <tr class="hover:bg-slate-50/80 dark:hover:bg-[#1a2636]/60 transition border-b border-slate-100 dark:border-[#202f42] text-xs">
                <td class="p-3 text-center text-slate-400 font-medium">${idx + 1}</td>
                <td class="p-3 font-bold text-slate-800 dark:text-slate-100">${escapeHtml(trf.namaPos)}</td>
                <td class="p-3">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold ${trf.kategori === 'BULANAN' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}">
                        ${escapeHtml(trf.kategori)}
                    </span>
                </td>
                <td class="p-3 font-black text-slate-800 dark:text-slate-100">${formatRupiah(trf.nominalDefault)}</td>
                <td class="p-3">${progBadge}</td>
                <td class="p-3 text-center">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold ${trf.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}">
                        ${trf.isActive ? 'Aktif' : 'Non-Aktif'}
                    </span>
                </td>
                <td class="p-3 text-right space-x-1">
                    <button type="button" onclick="openTarifModal('${escapeHtml(trf.tarifId)}')"
                        class="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#1c2836] transition" title="Edit Tarif">
                        <i class="fa-solid fa-pen-to-square text-xs text-blue-600"></i>
                    </button>
                    <button type="button" onclick="deleteMasterTarif('${escapeHtml(trf.tarifId)}')"
                        class="p-1.5 rounded-lg text-slate-600 hover:bg-rose-50 dark:text-slate-300 dark:hover:bg-rose-950/40 transition" title="Hapus Tarif">
                        <i class="fa-solid fa-trash-can text-xs text-rose-600"></i>
                    </button>
                </td>
            </tr>
        `;

        htmlMobile += `
            <div class="p-3.5 bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] shadow-xs space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="text-xs font-bold text-slate-800 dark:text-slate-100">${escapeHtml(trf.namaPos)}</div>
                        <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span class="px-1.5 py-0.5 rounded text-[9px] font-bold ${trf.kategori === 'BULANAN' ? 'bg-teal-50 text-teal-700 border border-teal-200/50' : 'bg-amber-50 text-amber-700 border border-amber-200/50'}">
                                ${escapeHtml(trf.kategori)}
                            </span>
                            ${progBadge}
                        </div>
                    </div>
                    <span class="px-2 py-0.5 rounded text-[9px] font-bold shrink-0 ${trf.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50' : 'bg-slate-100 text-slate-400'}">
                        ${trf.isActive ? 'Aktif' : 'Non-Aktif'}
                    </span>
                </div>
                <div class="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#202f42]">
                    <div>
                        <span class="text-[9px] text-slate-400 block">Nominal Standar</span>
                        <div class="text-sm font-black text-slate-800 dark:text-slate-100">${formatRupiah(trf.nominalDefault)}</div>
                    </div>
                    <div class="flex items-center space-x-1.5">
                        <button type="button" onclick="openTarifModal('${escapeHtml(trf.tarifId)}')"
                            class="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 rounded-xl text-xs font-bold transition flex items-center gap-1">
                            <i class="fa-solid fa-pen-to-square text-[10px]"></i> Edit
                        </button>
                        <button type="button" onclick="deleteMasterTarif('${escapeHtml(trf.tarifId)}')"
                            class="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 rounded-xl text-xs font-bold transition" title="Hapus">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });

    if (tbody) tbody.innerHTML = htmlDesktop;
    if (mobileList) mobileList.innerHTML = htmlMobile;
}
window.renderKeuanganTarifTable = renderKeuanganTarifTable;

function openTarifModal(tarifId = "") {
    const modal = document.getElementById('modal-keuangan-tarif');
    if (!modal) return;

    const idInput = document.getElementById('tarif-input-id');
    const namaInput = document.getElementById('tarif-input-nama');
    const katInput = document.getElementById('tarif-input-kategori');
    const nomInput = document.getElementById('tarif-input-nominal');
    const actInput = document.getElementById('tarif-input-active');
    const titleEl = document.getElementById('modal-tarif-title');

    let currentProgram = "SEMUA";

    if (tarifId) {
        const list = ASNKeuangan.data.tarifList || [];
        const t = list.find(x => x.tarifId === tarifId);
        if (t) {
            if (idInput) idInput.value = t.tarifId;
            if (namaInput) namaInput.value = t.namaPos;
            if (katInput) katInput.value = t.kategori;
            if (nomInput) nomInput.value = t.nominalDefault;
            currentProgram = t.program || "SEMUA";
            if (actInput) actInput.checked = t.isActive !== false;
            if (titleEl) titleEl.innerText = "Edit Master Tarif Biaya";
        }
    } else {
        if (idInput) idInput.value = "";
        if (namaInput) namaInput.value = "";
        if (katInput) katInput.value = "BULANAN";
        if (nomInput) nomInput.value = "";
        currentProgram = "SEMUA";
        if (actInput) actInput.checked = true;
        if (titleEl) titleEl.innerText = "Tambah Master Tarif Biaya";
    }

    // Populate dropdown Program secara dinamis sesuai Sheet "Programs" (kolom B: name)
    populateKeuanganTarifProgramDropdown(currentProgram);

    modal.classList.remove('hidden');
}
window.openTarifModal = openTarifModal;

function closeTarifModal() {
    const modal = document.getElementById('modal-keuangan-tarif');
    if (modal) modal.classList.add('hidden');
}
window.closeTarifModal = closeTarifModal;

async function submitSaveTarif() {
    const idInput = document.getElementById('tarif-input-id');
    const namaInput = document.getElementById('tarif-input-nama');
    const katInput = document.getElementById('tarif-input-kategori');
    const nomInput = document.getElementById('tarif-input-nominal');
    const progInput = document.getElementById('tarif-input-program');
    const actInput = document.getElementById('tarif-input-active');

    const nama = namaInput ? namaInput.value.trim() : "";
    const nominal = Number(nomInput ? nomInput.value : 0) || 0;

    if (!nama) {
        alert("Nama pos biaya wajib diisi.");
        return;
    }
    if (nominal <= 0) {
        alert("Nominal biaya harus lebih besar dari Rp 0.");
        return;
    }

    try {
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const payload = {
            token: token,
            tarifId: idInput ? idInput.value.trim() : "",
            namaPos: nama,
            kategori: katInput ? katInput.value : "BULANAN",
            tipePeriode: katInput ? katInput.value : "BULANAN",
            nominalDefault: nominal,
            program: progInput ? progInput.value : "SEMUA",
            isActive: actInput ? actInput.checked : true
        };

        const res = await apiPost("saveMasterTarif", payload);
        if (res && res.success) {
            closeTarifModal();
            loadAdminKeuanganData(true);
            if (typeof showToast === 'function') showToast("✅ Master tarif berhasil disimpan.");
        } else {
            alert("Gagal menyimpan tarif: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        alert("Error: " + e.message);
    }
}
window.submitSaveTarif = submitSaveTarif;

async function deleteMasterTarif(tarifId) {
    if (!confirm("Apakah Anda yakin ingin menghapus pos tarif ini?")) return;
    try {
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("deleteMasterTarif", { token, tarifId });
        if (res && res.success) {
            loadAdminKeuanganData(true);
            if (typeof showToast === 'function') showToast("✅ Tarif berhasil dihapus.");
        } else {
            alert("Gagal menghapus tarif: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        alert("Error: " + e.message);
    }
}
window.deleteMasterTarif = deleteMasterTarif;

// ====================================================================
// SUB-MODUL 5: BUKU KAS KELUAR (PENGELUARAN OPERASIONAL)
// ====================================================================

function populateKategoriPengeluaranDropdown() {
    const select = document.getElementById('pengeluaran-input-kategori');
    if (!select) return;
    const cats = ASNKeuangan.data.kategoriPengeluaranList || [];

    if (cats.length === 0) {
        select.innerHTML = `
            <option value="EXP-CAT-01">Dapur & Konsumsi Santri</option>
            <option value="EXP-CAT-02">Honorarium Asatidz & Pegawai</option>
            <option value="EXP-CAT-03">Utilitas (Listrik, Air & Internet)</option>
            <option value="EXP-CAT-04">Pemeliharaan Gedung & Sarpras</option>
            <option value="EXP-CAT-05">ATK & Kebutuhan Kantor</option>
            <option value="EXP-CAT-06">Kegiatan, Lomba & PHBI</option>
            <option value="EXP-CAT-07">Kesehatan & P3K Santri</option>
            <option value="EXP-CAT-08" selected>Kas Kecil & Pengeluaran Darurat</option>
        `;
        return;
    }

    let html = '';
    cats.forEach(c => {
        html += `<option value="${escapeHtml(c.kategoriId)}">${escapeHtml(c.namaKategori)} (${escapeHtml(c.tipe || 'OPERASIONAL')})</option>`;
    });
    select.innerHTML = html;
}
window.populateKategoriPengeluaranDropdown = populateKategoriPengeluaranDropdown;

function openModalPengeluaran() {
    const modal = document.getElementById('modal-keuangan-pengeluaran');
    if (!modal) return;

    const tglInput = document.getElementById('pengeluaran-input-tanggal');
    const nomInput = document.getElementById('pengeluaran-input-nominal');
    const penInput = document.getElementById('pengeluaran-input-penerima');
    const ketInput = document.getElementById('pengeluaran-input-keterangan');
    const metInput = document.getElementById('pengeluaran-input-metode');

    if (tglInput) tglInput.value = new Date().toISOString().substring(0, 10);
    if (nomInput) nomInput.value = '';
    if (penInput) penInput.value = '';
    if (ketInput) ketInput.value = '';
    if (metInput) metInput.value = 'TUNAI';

    populateKategoriPengeluaranDropdown();
    modal.classList.remove('hidden');
    if (nomInput) setTimeout(() => nomInput.focus(), 150);
}
window.openModalPengeluaran = openModalPengeluaran;

function closeModalPengeluaran() {
    const modal = document.getElementById('modal-keuangan-pengeluaran');
    if (modal) modal.classList.add('hidden');
}
window.closeModalPengeluaran = closeModalPengeluaran;

async function submitSavePengeluaran() {
    const roleCheck = checkKeuanganRoleAccess();
    if (!roleCheck.isAllowed) {
        alert("Akses ditolak: Hanya Super Admin, Admin, atau Bendahara yang diizinkan mencatat kas keluar.");
        return;
    }

    const tglInput = document.getElementById('pengeluaran-input-tanggal');
    const catInput = document.getElementById('pengeluaran-input-kategori');
    const nomInput = document.getElementById('pengeluaran-input-nominal');
    const penInput = document.getElementById('pengeluaran-input-penerima');
    const ketInput = document.getElementById('pengeluaran-input-keterangan');
    const metInput = document.getElementById('pengeluaran-input-metode');
    const btnSubmit = document.getElementById('btn-submit-pengeluaran');

    const tanggal = tglInput ? tglInput.value.trim() : "";
    const kategoriId = catInput ? catInput.value.trim() : "";
    const namaKategori = catInput && catInput.selectedOptions[0] ? catInput.selectedOptions[0].text.split(' (')[0].trim() : "Beban Operasional";
    const nominal = nomInput ? (Number(nomInput.value) || 0) : 0;
    const dibayarkanKepada = penInput ? penInput.value.trim() : "";
    const keterangan = ketInput ? ketInput.value.trim() : "";
    const metodeBayar = metInput ? metInput.value.trim() : "TUNAI";

    if (!tanggal) {
        alert("Pilih tanggal pengeluaran.");
        return;
    }
    if (nominal <= 0) {
        alert("Masukkan nominal pengeluaran lebih dari Rp 0.");
        if (nomInput) nomInput.focus();
        return;
    }
    if (!keterangan || keterangan.length < 3) {
        alert("Tuliskan keterangan / rincian keperluan pengeluaran (min. 3 karakter).");
        if (ketInput) ketInput.focus();
        return;
    }

    try {
        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...`;
        }

        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.savePengeluaran", {
            token: token,
            tanggal: tanggal,
            kategoriId: kategoriId,
            namaKategori: namaKategori,
            nominal: nominal,
            metodeBayar: metodeBayar,
            dibayarkanKepada: dibayarkanKepada,
            keterangan: keterangan
        });

        if (res && res.success) {
            closeModalPengeluaran();
            if (typeof showToast === 'function') {
                showToast(`✅ ${res.message || "Pengeluaran kas berhasil dicatat."}`);
            } else {
                alert(res.message);
            }
            loadAdminKeuanganData(true);
        } else {
            alert("Gagal mencatat pengeluaran: " + ((res && res.message) || "Terjadi kesalahan sistem."));
        }
    } catch (e) {
        alert("Error pengeluaran: " + e.message);
    } finally {
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = `Simpan Kas Keluar`;
        }
    }
}
window.submitSavePengeluaran = submitSavePengeluaran;

async function promptVoidPengeluaran(pengeluaranId, noBukti, nominal) {
    const roleCheck = checkKeuanganRoleAccess();
    if (!roleCheck.isAllowed) {
        alert("Akses ditolak: Hanya Super Admin, Admin, atau Bendahara yang diizinkan membatalkan pengeluaran.");
        return;
    }

    const alasan = prompt(
        `⚠️ KONFIRMASI PEMBATALAN PENGELUARAN (VOID)\n\n` +
        `• No. Bukti : ${noBukti || pengeluaranId}\n` +
        `• Nominal   : ${formatRupiah(nominal)}\n\n` +
        `PERHATIAN:\n` +
        `Pengeluaran ini akan dibatalkan, total beban bulan ini akan dikurangi kembali.\n\n` +
        `Silakan ketik alasan pembatalan (wajib, min. 3 karakter):`
    );

    if (alasan === null) return;
    const trimmed = alasan.trim();
    if (!trimmed || trimmed.length < 3) {
        alert("Alasan pembatalan wajib diisi minimal 3 karakter untuk audit trail pembukuan.");
        return;
    }

    try {
        if (typeof showToast === 'function') showToast("⏳ Memproses pembatalan pengeluaran...");
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.batalPengeluaran", {
            token: token,
            pengeluaranId: pengeluaranId,
            alasan: trimmed
        });

        if (res && res.success) {
            if (typeof showToast === 'function') {
                showToast(`✅ ${res.message || "Pengeluaran berhasil dibatalkan (VOID)."}`);
            } else {
                alert(res.message);
            }
            loadAdminKeuanganData(true);
        } else {
            alert("Gagal membatalkan pengeluaran: " + ((res && res.message) || "Terjadi kesalahan."));
        }
    } catch (e) {
        alert("Error pembatalan pengeluaran: " + e.message);
    }
}
window.promptVoidPengeluaran = promptVoidPengeluaran;

function renderKeuanganPengeluaranTable() {
    const tbody = document.getElementById('keuangan-pengeluaran-table-body');
    const mobileList = document.getElementById('keuangan-pengeluaran-mobile-list');
    const list = ASNKeuangan.data.recentExpenses || [];

    if (!tbody && !mobileList) return;

    if (list.length === 0) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Belum ada catatan pengeluaran kas. Klik 'Catat Kas Keluar' untuk menambah.</td></tr>`;
        if (mobileList) mobileList.innerHTML = `<div class="p-6 text-center bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] text-xs text-slate-400"><i class="fa-solid fa-money-bill-transfer text-2xl text-slate-300 dark:text-slate-600 block mb-1.5"></i>Belum ada riwayat pengeluaran kas keluar.</div>`;
        return;
    }

    let htmlDesktop = '';
    let htmlMobile = '';

    list.forEach((exp, idx) => {
        const isVoid = String(exp.status || '').toUpperCase() === 'VOID' || String(exp.keterangan || '').includes('[VOID');
        const statusBadge = isVoid
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300"><i class="fa-solid fa-ban text-[9px]"></i> VOID</span>`
            : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300"><i class="fa-solid fa-circle-check text-[9px]"></i> Terbayar</span>`;

        const nomDisplay = isVoid
            ? `<span class="line-through text-slate-400 font-semibold">${formatRupiah(exp.nominal)}</span>`
            : `<span class="font-black text-rose-600 dark:text-rose-400">${formatRupiah(exp.nominal)}</span>`;

        htmlDesktop += `
            <tr class="hover:bg-slate-50/80 dark:hover:bg-[#1a2636]/60 transition border-b border-slate-100 dark:border-[#202f42] text-xs ${isVoid ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''}">
                <td class="p-3 text-center text-slate-400 font-medium">${idx + 1}</td>
                <td class="p-3 font-mono font-bold ${isVoid ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-200'}">${escapeHtml(exp.noBukti || exp.pengeluaranId)}</td>
                <td class="p-3 text-slate-500">${formatTglIndo(exp.tanggal)}</td>
                <td class="p-3 font-bold text-slate-800 dark:text-slate-100">${escapeHtml(exp.namaKategori)}</td>
                <td class="p-3 text-slate-600 dark:text-slate-300">
                    <div class="font-semibold">${escapeHtml(exp.dibayarkanKepada || '-')}</div>
                    <div class="text-[10px] text-slate-400 truncate max-w-xs">${escapeHtml(exp.keterangan || '')}</div>
                </td>
                <td class="p-3 font-bold">${nomDisplay}</td>
                <td class="p-3">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-[#1c2836] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#253447]">
                        ${escapeHtml(exp.metodeBayar)}
                    </span>
                </td>
                <td class="p-3 text-center">${statusBadge}</td>
                <td class="p-3 text-right">
                    ${!isVoid ? `
                        <button type="button" onclick="promptVoidPengeluaran('${escapeHtml(exp.pengeluaranId)}', '${escapeHtml(exp.noBukti)}', ${Number(exp.nominal) || 0})"
                            class="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition" title="Batalkan Pengeluaran (VOID)">
                            <i class="fa-solid fa-ban text-xs"></i>
                        </button>
                    ` : '<span class="text-slate-300 text-xs">-</span>'}
                </td>
            </tr>
        `;

        htmlMobile += `
            <div class="p-3.5 bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] shadow-xs space-y-2.5 ${isVoid ? 'border-rose-200/80 bg-rose-50/10' : ''}">
                <div class="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-[#202f42] pb-2">
                    <div class="flex items-center space-x-2">
                        <span class="font-mono text-xs font-bold ${isVoid ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-200'}">${escapeHtml(exp.noBukti || exp.pengeluaranId)}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        ${statusBadge}
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-[#1c2836] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#253447]">
                            ${escapeHtml(exp.metodeBayar)}
                        </span>
                    </div>
                </div>
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="text-xs font-bold text-slate-800 dark:text-slate-100">${escapeHtml(exp.namaKategori)}</div>
                        <div class="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">${escapeHtml(exp.dibayarkanKepada || '-')}</div>
                        <div class="text-[10px] text-slate-400 mt-0.5">${escapeHtml(exp.keterangan || '')}</div>
                        <div class="text-[9px] text-slate-400 mt-1">${formatTglIndo(exp.tanggal)} • Oleh: ${escapeHtml(exp.petugas || 'Bendahara')}</div>
                    </div>
                    <div class="text-right shrink-0">
                        <div class="text-sm font-black ${isVoid ? 'text-slate-400 line-through' : 'text-rose-600 dark:text-rose-400'}">${formatRupiah(exp.nominal)}</div>
                    </div>
                </div>
                ${!isVoid ? `
                    <div class="pt-1 flex items-center justify-end">
                        <button type="button" onclick="promptVoidPengeluaran('${escapeHtml(exp.pengeluaranId)}', '${escapeHtml(exp.noBukti)}', ${Number(exp.nominal) || 0})"
                            class="py-1 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 rounded-lg text-xs font-bold transition flex items-center gap-1 border border-rose-200 dark:border-rose-900/40">
                            <i class="fa-solid fa-ban text-[10px]"></i>
                            <span>Batalkan (VOID)</span>
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    });

    if (tbody) tbody.innerHTML = htmlDesktop;
    if (mobileList) mobileList.innerHTML = htmlMobile;
}
window.renderKeuanganPengeluaranTable = renderKeuanganPengeluaranTable;

// ====================================================================
// SUB-MODUL 6: REKONSILIASI TUTUP KASIR HARIAN
// ====================================================================

function loadTutupKasirRealtime() {
    const today = new Date().toISOString().substring(0, 10);
    const dateDisplay = document.getElementById('tutup-kasir-date-display');
    if (dateDisplay) dateDisplay.innerText = formatTglIndo(today);

    const sum = ASNKeuangan.data.summary || {};
    const masukTunaiEl = document.getElementById('tutup-kasir-masuk-tunai');
    const nonTunaiEl = document.getElementById('tutup-kasir-non-tunai');
    const keluarTunaiEl = document.getElementById('tutup-kasir-keluar-tunai');

    const masukTunai = Number(sum.kasMasukHariIniTunai) || 0;
    const nonTunai = Number(sum.kasMasukHariIniNonTunai) || 0;
    const keluarTunai = Number(sum.kasKeluarHariIniTunai) || 0;

    if (masukTunaiEl) masukTunaiEl.innerText = formatRupiah(masukTunai);
    if (nonTunaiEl) nonTunaiEl.innerText = `(Transfer/QRIS: ${formatRupiah(nonTunai)})`;
    if (keluarTunaiEl) keluarTunaiEl.innerText = formatRupiah(keluarTunai);

    calcTutupKasirSelisih();
    renderKeuanganClosingTable();
}
window.loadTutupKasirRealtime = loadTutupKasirRealtime;

function calcTutupKasirSelisih() {
    const modalAwalInput = document.getElementById('tutup-kasir-modal-awal');
    const saldoFisikInput = document.getElementById('tutup-kasir-saldo-fisik');
    const saldoSistemEl = document.getElementById('tutup-kasir-saldo-sistem');
    const selisihBadge = document.getElementById('tutup-kasir-selisih-badge');
    const selisihNominalEl = document.getElementById('tutup-kasir-selisih-nominal');

    const sum = ASNKeuangan.data.summary || {};
    const modalAwal = modalAwalInput ? (Number(modalAwalInput.value) || 0) : 0;
    const masukTunai = Number(sum.kasMasukHariIniTunai) || 0;
    const keluarTunai = Number(sum.kasKeluarHariIniTunai) || 0;

    const saldoSistem = (modalAwal + masukTunai) - keluarTunai;
    if (saldoSistemEl) saldoSistemEl.innerText = formatRupiah(saldoSistem);

    const fisikVal = saldoFisikInput ? saldoFisikInput.value.trim() : "";
    if (!fisikVal) {
        if (selisihBadge) {
            selisihBadge.innerText = "Masukkan hitungan uang fisik...";
            selisihBadge.className = "text-xs font-semibold text-slate-400";
        }
        if (selisihNominalEl) selisihNominalEl.innerText = "Selisih: Rp 0";
        return;
    }

    const saldoFisik = Number(fisikVal) || 0;
    const selisih = saldoFisik - saldoSistem;

    if (selisihNominalEl) {
        selisihNominalEl.innerText = `Selisih: ${formatRupiah(selisih)}`;
    }

    if (selisihBadge) {
        if (selisih === 0) {
            selisihBadge.innerText = "✅ SEIMBANG (Uang Fisik Klop)";
            selisihBadge.className = "text-sm font-black text-emerald-600 dark:text-emerald-400";
        } else if (selisih > 0) {
            selisihBadge.innerText = `⚠️ LEBIH KAS (+${formatRupiah(selisih)})`;
            selisihBadge.className = "text-sm font-black text-teal-600 dark:text-teal-400";
        } else {
            selisihBadge.innerText = `🚨 SELISIH KURANG (-${formatRupiah(Math.abs(selisih))})`;
            selisihBadge.className = "text-sm font-black text-rose-600 dark:text-rose-400";
        }
    }
}
window.calcTutupKasirSelisih = calcTutupKasirSelisih;

async function submitTutupKasir() {
    const roleCheck = checkKeuanganRoleAccess();
    if (!roleCheck.isAllowed) {
        alert("Akses ditolak: Hanya kasir / bendahara yang berwenang melakukan tutup kasir.");
        return;
    }

    const modalAwalInput = document.getElementById('tutup-kasir-modal-awal');
    const saldoFisikInput = document.getElementById('tutup-kasir-saldo-fisik');
    const catatanInput = document.getElementById('tutup-kasir-catatan');
    const btnSubmit = document.getElementById('btn-submit-tutup-kasir');

    const fisikVal = saldoFisikInput ? saldoFisikInput.value.trim() : "";
    if (fisikVal === "") {
        alert("Silakan masukkan jumlah uang fisik yang ada di laci kasir terlebih dahulu.");
        if (saldoFisikInput) saldoFisikInput.focus();
        return;
    }

    const modalAwal = modalAwalInput ? (Number(modalAwalInput.value) || 0) : 0;
    const saldoFisik = Number(fisikVal) || 0;
    const catatan = catatanInput ? catatanInput.value.trim() : "";
    const sum = ASNKeuangan.data.summary || {};
    const masukTunai = Number(sum.kasMasukHariIniTunai) || 0;
    const masukTransfer = Number(sum.kasMasukHariIniNonTunai) || 0;
    const keluarTunai = Number(sum.kasKeluarHariIniTunai) || 0;
    const saldoSistem = (modalAwal + masukTunai) - keluarTunai;
    const selisih = saldoFisik - saldoSistem;

    if (!confirm(`Konfirmasi Tutup Kasir Hari Ini:\n• Saldo Sistem: ${formatRupiah(saldoSistem)}\n• Uang Fisik: ${formatRupiah(saldoFisik)}\n• Selisih: ${formatRupiah(selisih)}\n\nLanjutkan mengunci rekonsiliasi kasir?`)) {
        return;
    }

    try {
        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...`;
        }

        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.submitTutupKasir", {
            token: token,
            tanggal: new Date().toISOString().substring(0, 10),
            modalAwal: modalAwal,
            masukTunai: masukTunai,
            masukTransfer: masukTransfer,
            keluarTunai: keluarTunai,
            saldoFisik: saldoFisik,
            catatan: catatan
        });

        if (res && res.success) {
            if (typeof showToast === 'function') {
                showToast(`✅ ${res.message || "Tutup kasir berhasil disimpan."}`);
            } else {
                alert(res.message);
            }
            if (saldoFisikInput) saldoFisikInput.value = '';
            if (catatanInput) catatanInput.value = '';
            loadAdminKeuanganData(true);
        } else {
            alert("Gagal tutup kasir: " + ((res && res.message) || "Terjadi kesalahan sistem."));
        }
    } catch (e) {
        alert("Error tutup kasir: " + e.message);
    } finally {
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = `<i class="fa-solid fa-lock text-xs mr-1"></i> Kunci & Simpan Tutup Kasir`;
        }
    }
}
window.submitTutupKasir = submitTutupKasir;

function renderKeuanganClosingTable() {
    const tbody = document.getElementById('keuangan-closing-table-body');
    const mobileList = document.getElementById('keuangan-closing-mobile-list');
    const list = ASNKeuangan.data.recentClosingList || [];

    if (!tbody && !mobileList) return;

    if (list.length === 0) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Belum ada arsip rekonsiliasi tutup kasir.</td></tr>`;
        if (mobileList) mobileList.innerHTML = `<div class="p-6 text-center bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] text-xs text-slate-400">Belum ada arsip tutup kasir.</div>`;
        return;
    }

    let htmlDesktop = '';
    let htmlMobile = '';

    list.forEach((c, idx) => {
        const sel = Number(c.selisih) || 0;
        let selBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Paspasan</span>`;
        if (sel > 0) selBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">+${formatRupiah(sel)}</span>`;
        else if (sel < 0) selBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">${formatRupiah(sel)}</span>`;

        htmlDesktop += `
            <tr class="hover:bg-slate-50/80 dark:hover:bg-[#1a2636]/60 transition border-b border-slate-100 dark:border-[#202f42] text-xs">
                <td class="p-2.5 text-center text-slate-400">${idx + 1}</td>
                <td class="p-2.5 font-bold text-slate-800 dark:text-slate-100">${formatTglIndo(c.tanggal)}</td>
                <td class="p-2.5 text-slate-600 dark:text-slate-300">${escapeHtml(c.namaKasir || '-')}</td>
                <td class="p-2.5">${formatRupiah(c.modalAwal)}</td>
                <td class="p-2.5 font-bold text-emerald-600">${formatRupiah(c.masukTunai)}</td>
                <td class="p-2.5 font-bold text-blue-600">${formatRupiah(c.saldoSistem)}</td>
                <td class="p-2.5 font-black text-slate-800 dark:text-slate-100">${formatRupiah(c.saldoFisik)}</td>
                <td class="p-2.5 text-center">${selBadge}</td>
                <td class="p-2.5 text-[11px] text-slate-500 max-w-xs truncate">${escapeHtml(c.catatan || '-')}</td>
            </tr>
        `;

        htmlMobile += `
            <div class="p-3 bg-white dark:bg-[#15202d] rounded-2xl border border-slate-100 dark:border-[#253447] text-xs space-y-1.5">
                <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-800 dark:text-slate-100">${formatTglIndo(c.tanggal)}</span>
                    ${selBadge}
                </div>
                <div class="flex items-center justify-between text-slate-500">
                    <span>Kasir: ${escapeHtml(c.namaKasir || '-')}</span>
                    <span>Fisik: <strong class="text-slate-800 dark:text-slate-100">${formatRupiah(c.saldoFisik)}</strong></span>
                </div>
            </div>
        `;
    });

    if (tbody) tbody.innerHTML = htmlDesktop;
    if (mobileList) mobileList.innerHTML = htmlMobile;
}
window.renderKeuanganClosingTable = renderKeuanganClosingTable;

// ====================================================================
// SUB-MODUL 7: LAPORAN ARUS KAS & NERACA PESANTREN
// ====================================================================

function renderKeuanganLaporanView() {
    const { sum, totalMasuk, totalKeluar, surplusDefisit } = computeKeuanganSummary();

    const elMasuk = document.getElementById('laporan-total-masuk');
    const elKeluar = document.getElementById('laporan-total-keluar');
    const elSurplus = document.getElementById('laporan-surplus-defisit');
    const elPeriode = document.getElementById('laporan-periode-text');
    const elKopLaporan = document.getElementById('laporan-kop-nama');
    const container = document.getElementById('laporan-breakdown-kategori');

    if (elKopLaporan) {
        elKopLaporan.innerText = getNamaLembagaKuitansi().toUpperCase();
    }

    const now = new Date();
    const namaBulan = getNamaBulanIndo(now.getMonth() + 1);
    if (elPeriode) elPeriode.innerText = `Bulan ${namaBulan} ${now.getFullYear()}`;

    if (elMasuk) elMasuk.innerText = formatRupiah(totalMasuk);
    if (elKeluar) elKeluar.innerText = formatRupiah(totalKeluar);
    if (elSurplus) {
        if (surplusDefisit >= 0) {
            elSurplus.innerText = formatRupiah(surplusDefisit);
            elSurplus.className = "text-base sm:text-lg font-black text-teal-700 dark:text-teal-300";
        } else {
            elSurplus.innerText = `-${formatRupiah(Math.abs(surplusDefisit))}`;
            elSurplus.className = "text-base sm:text-lg font-black text-rose-600 dark:text-rose-400";
        }
    }

    if (!container) return;

    // Breakdown per kategori pengeluaran
    const expenses = ASNKeuangan.data.recentExpenses || [];
    const catTotals = {};

    expenses.forEach(exp => {
        if (String(exp.status || '').toUpperCase() !== 'VOID') {
            const cat = exp.namaKategori || 'Lain-lain';
            catTotals[cat] = (catTotals[cat] || 0) + (Number(exp.nominal) || 0);
        }
    });

    const catEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
    if (catEntries.length === 0) {
        container.innerHTML = `<div class="p-4 text-center text-slate-400 text-xs">Belum ada pengeluaran kas operasional bulan ini.</div>`;
        return;
    }

    let html = '';
    catEntries.forEach(([catName, nom]) => {
        const pct = totalKeluar > 0 ? Math.round((nom / totalKeluar) * 100) : 0;
        html += `
            <div class="p-3 bg-white dark:bg-[#15202d] flex items-center justify-between gap-3">
                <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between mb-1">
                        <span class="font-bold text-slate-800 dark:text-slate-100 truncate">${escapeHtml(catName)}</span>
                        <span class="font-bold text-rose-600 dark:text-rose-400 shrink-0 ml-2">${formatRupiah(nom)} (${pct}%)</span>
                    </div>
                    <div class="w-full bg-slate-100 dark:bg-[#1c2836] h-1.5 rounded-full overflow-hidden">
                        <div class="bg-rose-500 h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}
window.renderKeuanganLaporanView = renderKeuanganLaporanView;

function printLaporanKeuangan() {
    window.print();
}
window.printLaporanKeuangan = printLaporanKeuangan;

// ====================================================================
// FASE 3: VERIFIKASI TRANSFER ONLINE, WHATSAPP BILLING & PORTAL WALI
// ====================================================================

/**
 * Render Tabel Konfirmasi Transfer Online Santri/Wali untuk Verifikasi Bendahara
 */
function renderKeuanganVerifikasiTable() {
    const list = ASNKeuangan.data.recentKonfirmasiList || [];
    const tbody = document.getElementById('keuangan-verifikasi-table-body');
    const mobileContainer = document.getElementById('keuangan-verifikasi-mobile-list');

    if (!tbody && !mobileContainer) return;

    if (list.length === 0) {
        const emptyMsg = `<tr><td colspan="8" class="py-8 text-center text-slate-400 text-xs">Belum ada pengajuan konfirmasi transfer online dari wali santri.</td></tr>`;
        if (tbody) tbody.innerHTML = emptyMsg;
        if (mobileContainer) mobileContainer.innerHTML = `<div class="p-6 bg-white dark:bg-[#15202d] rounded-2xl text-center text-slate-400 text-xs border border-slate-100 dark:border-[#253447]">Belum ada data transfer online masuk.</div>`;
        return;
    }

    let desktopHtml = '';
    let mobileHtml = '';

    list.forEach((item, index) => {
        const st = String(item.status || 'PENDING').toUpperCase();
        let statusBadge = '';
        let actionButtons = '';

        if (st === 'VERIFIED') {
            statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60"><i class="fa-solid fa-check mr-1"></i>Lunas / Verified</span>`;
            actionButtons = item.noKuitansi ? `<span class="font-mono text-[10px] font-bold text-emerald-600 block">${escapeHtml(item.noKuitansi)}</span>` : '<span class="text-[10px] text-slate-400">Selesai</span>';
        } else if (st === 'REJECTED') {
            statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/60"><i class="fa-solid fa-xmark mr-1"></i>Ditolak</span>`;
            actionButtons = `<span class="text-[10px] text-slate-400 italic" title="${escapeHtml(item.catatanVerifikasi || '')}">Ditolak</span>`;
        } else {
            statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60 animate-pulse"><i class="fa-solid fa-clock mr-1"></i>Menunggu Verifikasi</span>`;
            actionButtons = `
                <div class="flex items-center justify-end space-x-1.5">
                    <button type="button" onclick="confirmVerifyTransfer('${escapeHtml(item.konfirmasiId)}')"
                        class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition shadow-xs active:scale-95 flex items-center gap-1"
                        title="Verifikasi & Terbitkan Kuitansi Kas">
                        <i class="fa-solid fa-check"></i>
                        <span>Setujui</span>
                    </button>
                    <button type="button" onclick="promptRejectTransfer('${escapeHtml(item.konfirmasiId)}')"
                        class="px-2 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded-lg text-[10px] font-bold transition"
                        title="Tolak Pembayaran">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            `;
        }

        const buktiThumbnail = item.buktiTransferUrl ? `
            <button type="button" onclick="previewBuktiTransfer('${encodeURIComponent(item.buktiTransferUrl)}', '${escapeHtml(item.namaPengirim)}', '${escapeHtml(item.konfirmasiId)}')"
                class="px-2 py-1 bg-slate-100 hover:bg-cyan-50 dark:bg-[#1c2836] text-cyan-600 dark:text-cyan-400 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-[#2c3d52] flex items-center gap-1 mx-auto transition">
                <i class="fa-solid fa-image"></i>
                <span>Lihat Bukti</span>
            </button>
        ` : `<span class="text-[10px] text-slate-400 italic">Tidak ada foto</span>`;

        // Desktop Row
        desktopHtml += `
            <tr class="border-b border-slate-100 dark:border-[#253447] hover:bg-slate-50/50 dark:hover:bg-[#182332] transition">
                <td class="py-3 px-3 text-center text-slate-400 font-medium">${index + 1}</td>
                <td class="py-3 px-3">
                    <div class="font-mono font-bold text-slate-800 dark:text-slate-100">${escapeHtml(item.konfirmasiId)}</div>
                    <div class="text-[10px] text-slate-400">${escapeHtml(item.tanggalTransfer || item.createdAt.substring(0, 10))}</div>
                </td>
                <td class="py-3 px-3">
                    <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(item.studentName)}</div>
                    <div class="text-[10px] text-slate-400 font-mono">ID: ${escapeHtml(item.studentId)}</div>
                </td>
                <td class="py-3 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                    ${formatRupiah(item.nominalTransfer)}
                </td>
                <td class="py-3 px-3">
                    <div class="font-semibold text-slate-700 dark:text-slate-200">${escapeHtml(item.bankTujuan)}</div>
                    <div class="text-[10px] text-slate-400 truncate">a.n ${escapeHtml(item.namaPengirim)}</div>
                </td>
                <td class="py-3 px-3 text-center">${buktiThumbnail}</td>
                <td class="py-3 px-3 text-center">${statusBadge}</td>
                <td class="py-3 px-3 text-right">${actionButtons}</td>
            </tr>
        `;

        // Mobile Card
        mobileHtml += `
            <div class="bg-white dark:bg-[#15202d] p-3.5 rounded-2xl border border-slate-100 dark:border-[#253447] shadow-xs space-y-2.5">
                <div class="flex items-center justify-between">
                    <div>
                        <span class="font-mono text-[10px] font-bold text-slate-500">${escapeHtml(item.konfirmasiId)}</span>
                        <h4 class="font-bold text-xs text-slate-800 dark:text-slate-100 mt-0.5">${escapeHtml(item.studentName)}</h4>
                    </div>
                    <div>${statusBadge}</div>
                </div>
                <div class="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-[#253447]">
                    <div>
                        <span class="text-[10px] text-slate-400 block">${escapeHtml(item.bankTujuan)} a.n ${escapeHtml(item.namaPengirim)}</span>
                        <div class="font-bold text-emerald-600 dark:text-emerald-400">${formatRupiah(item.nominalTransfer)}</div>
                    </div>
                    <div class="flex items-center space-x-2">
                        ${buktiThumbnail}
                        ${st === 'PENDING' ? `
                            <button type="button" onclick="confirmVerifyTransfer('${escapeHtml(item.konfirmasiId)}')"
                                class="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold shadow-xs">
                                Setujui
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    });

    if (tbody) tbody.innerHTML = desktopHtml;
    if (mobileContainer) mobileContainer.innerHTML = mobileHtml;
}
window.renderKeuanganVerifikasiTable = renderKeuanganVerifikasiTable;

/**
 * Pratinjau Modal Gambar Bukti Transfer
 */
function previewBuktiTransfer(imgUrlEncoded, senderName, konfirmasiId) {
    const imgUrl = decodeURIComponent(imgUrlEncoded || '');
    const modal = document.getElementById('modal-preview-bukti-transfer');
    const img = document.getElementById('modal-preview-bukti-image');
    const sub = document.getElementById('modal-preview-bukti-subtitle');
    const sender = document.getElementById('modal-preview-bukti-sender');
    const dl = document.getElementById('modal-preview-bukti-download');

    if (!imgUrl || !modal) return;

    if (img) img.src = imgUrl;
    if (sub) sub.innerText = `Konfirmasi #${konfirmasiId}`;
    if (sender) sender.innerText = `Pengirim: ${senderName || '-'}`;
    if (dl) {
        dl.href = imgUrl;
        dl.download = `Bukti_${konfirmasiId}.jpg`;
    }

    modal.classList.remove('hidden');
}
window.previewBuktiTransfer = previewBuktiTransfer;

function closeModalPreviewBuktiTransfer() {
    const modal = document.getElementById('modal-preview-bukti-transfer');
    if (modal) modal.classList.add('hidden');
}
window.closeModalPreviewBuktiTransfer = closeModalPreviewBuktiTransfer;

/**
 * Setujui & Verifikasi Konfirmasi Transfer Online oleh Bendahara
 */
async function confirmVerifyTransfer(konfirmasiId) {
    if (!konfirmasiId) return;
    if (!confirm(`Verifikasi dan setujui konfirmasi transfer ${konfirmasiId}?\nSistem akan secara otomatis melunasi tagihan santri dan menerbitkan kuitansi kas resmi.`)) return;

    try {
        if (typeof showToast === 'function') showToast("⏳ Memproses verifikasi transfer...");
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.verifyKonfirmasiTransfer", {
            token: token,
            konfirmasiId: konfirmasiId,
            actionType: "VERIFY"
        });

        if (res && res.success) {
            if (typeof showToast === 'function') {
                showToast(`✅ ${res.message}`);
            } else {
                alert(res.message);
            }
            loadAdminKeuanganData(true);
        } else {
            alert("Gagal verifikasi transfer: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        console.error("[CONFIRM VERIFY TRANSFER ERROR]", e);
        alert("Error: " + e.message);
    }
}
window.confirmVerifyTransfer = confirmVerifyTransfer;

/**
 * Tolak Konfirmasi Transfer Online
 */
async function promptRejectTransfer(konfirmasiId) {
    if (!konfirmasiId) return;
    const alasan = prompt("Masukkan alasan penolakan konfirmasi transfer (misal: Bukti transfer tidak jelas / dana belum masuk rekening pesantren):");
    if (!alasan || alasan.trim().length < 3) {
        alert("Penolakan dibatalkan. Alasan penolakan wajib diisi.");
        return;
    }

    try {
        if (typeof showToast === 'function') showToast("⏳ Memproses penolakan transfer...");
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.verifyKonfirmasiTransfer", {
            token: token,
            konfirmasiId: konfirmasiId,
            actionType: "REJECT",
            alasan: alasan.trim()
        });

        if (res && res.success) {
            if (typeof showToast === 'function') showToast(`✅ Transfer ${konfirmasiId} ditolak.`);
            loadAdminKeuanganData(true);
        } else {
            alert("Gagal menolak transfer: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        console.error("[PROMPT REJECT TRANSFER ERROR]", e);
        alert("Error: " + e.message);
    }
}
window.promptRejectTransfer = promptRejectTransfer;

/**
 * Kalkulasi Data WhatsApp Billing Langsung dari In-Memory Data (Zero-Delay & Resilient)
 */
function generateLocalBroadcastList(filterPeriode, filterProgram) {
    const allTagihan = (ASNKeuangan.data && ASNKeuangan.data.tagihanList) || [];
    const allStudents = (ASNKeuangan.data && ASNKeuangan.data.students) || (window.adminStudentsData || []);

    const studentMap = {};
    allStudents.forEach(st => {
        const id = st.studentId || st.id;
        if (id) studentMap[id] = st;
    });

    const unpaidMap = {};
    const normFilterPeriode = filterPeriode ? normalizeYearMonthTagihan(filterPeriode) : "";

    allTagihan.forEach(t => {
        const status = String(t.status || "").trim().toUpperCase();
        if (status === "LUNAS" || status === "PAID") return;

        const sId = t.studentId;
        if (!sId) return;

        const stInfo = studentMap[sId] || { name: t.studentName, program: t.studentProgram, phone: t.phone || "" };

        // Filter Program
        if (filterProgram && filterProgram !== "SEMUA" && filterProgram !== "ALL") {
            const prog = String(stInfo.program || t.studentProgram || "").toLowerCase();
            const target = filterProgram.toLowerCase();
            if (!prog.includes(target) && !target.includes(prog)) return;
        }

        // Filter Periode
        if (normFilterPeriode) {
            const curPer = normalizeYearMonthTagihan(t.periode);
            if (curPer && curPer !== normFilterPeriode) return;
        }

        const sisa = Number(t.sisaTagihan !== undefined ? t.sisaTagihan : (t.nominalTagihan - (t.nominalTerbayar || 0))) || 0;
        if (sisa <= 0) return;

        if (!unpaidMap[sId]) {
            let phone = String(stInfo.phone || stInfo.no_hp || stInfo.telepon || stInfo.whatsapp || stInfo.no_wa || t.phone || "").trim();
            if (!phone && typeof getStudentPhoneNumber === 'function') {
                phone = getStudentPhoneNumber(sId, t.nis || t.studentNis);
            }
            unpaidMap[sId] = {
                studentId: sId,
                studentName: stInfo.name || stInfo.nama || t.studentName,
                program: stInfo.program || t.studentProgram || "Tahfidz",
                phone: phone,
                totalTunggakan: 0,
                items: []
            };
        }

        unpaidMap[sId].totalTunggakan += sisa;
        unpaidMap[sId].items.push({
            namaPos: t.namaPos || "Tagihan",
            periode: t.periode || "-",
            sisa: sisa
        });
    });

    const list = Object.values(unpaidMap).map(st => {
        let rincianText = st.items.map(it => `• ${it.namaPos} (${it.periode}): ${formatRupiah(it.sisa)}`).join("\n");
        let rawWa = String(st.phone || "").replace(/[^0-9]/g, "");
        if (rawWa.startsWith("0")) rawWa = "62" + rawWa.substring(1);

        const template = 
`Assalamu'alaikum Wr. Wb.
Yth. Bapak/Ibu Wali Santri dari ananda *${st.studentName}* (${st.program}).

Semoga senantiasa dalam limpahan taufiq dan hidayah Allah SWT.

Kami dari Administrasi & Keuangan PPTQ Roudlotul Mubarokah menginformasikan rincian kewajiban administrasi santri yang belum terselesaikan:

${rincianText}

*Total Kewajiban: ${formatRupiah(st.totalTunggakan)}*

Pembayaran dapat dilakukan melalui loket kantor pesantren atau transfer ke rekening resmi:
Bank Syariah Indonesia (BSI)
No. Rekening: *7200-888-999*
A.n: *PPTQ ROUDLOTUL MUBAROKAH*

Mohon konfirmasi setelah melakukan transfer melalui portal resmi wali santri:
https://mubarokah.my.id/portal-wali

Jazakumullah Khairan Katsiran.
Wassalamu'alaikum Wr. Wb.`;

        let waLink = rawWa ? `https://wa.me/${rawWa}?text=${encodeURIComponent(template)}` : "";

        return {
            ...st,
            messageTemplate: template,
            waLink: waLink
        };
    });

    list.sort((a, b) => b.totalTunggakan - a.totalTunggakan);
    return list;
}

/**
 * Memuat Data WhatsApp Billing & Pengingat Tagihan Terjadwal (Hybrid Resilient)
 */
async function loadBroadcastTagihanData() {
    const tbody = document.getElementById('keuangan-broadcast-table-body');
    const mobileContainer = document.getElementById('keuangan-broadcast-mobile-list');
    const statCount = document.getElementById('broadcast-stat-count');
    const statNominal = document.getElementById('broadcast-stat-nominal');

    const periodeInput = document.getElementById('broadcast-filter-periode');
    const programSelect = document.getElementById('broadcast-filter-program');

    const periode = periodeInput ? periodeInput.value : '';
    const program = programSelect ? programSelect.value : 'SEMUA';

    if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400 text-xs"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Mengkalkulasi daftar tagihan santri...</td></tr>`;

    try {
        let list = [];
    try {
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.getBroadcastTagihanList", {
            token: token,
            periode: periode,
            program: program
        });

        if (res && res.success && Array.isArray(res.broadcastList)) {
            list = res.broadcastList;
        } else {
            list = generateLocalBroadcastList(periode, program);
        }
    } catch (err) {
        console.warn("[BROADCAST] Network API gagal, fallback ke kalkulasi data lokal:", err);
        list = generateLocalBroadcastList(periode, program);
    }
        const totalNominal = list.reduce((acc, curr) => acc + (Number(curr.totalTunggakan) || 0), 0);

        if (statCount) statCount.innerText = `${list.length} Santri`;
        if (statNominal) statNominal.innerText = `(${formatRupiah(totalNominal)})`;

        if (list.length === 0) {
            const emptyMsg = `<tr><td colspan="7" class="py-8 text-center text-slate-400 text-xs">Alhamdulillah, seluruh santri telah lunas untuk kriteria yang dipilih.</td></tr>`;
            if (tbody) tbody.innerHTML = emptyMsg;
            if (mobileContainer) mobileContainer.innerHTML = `<div class="p-6 bg-white dark:bg-[#15202d] rounded-2xl text-center text-slate-400 text-xs border border-slate-100 dark:border-[#253447]">Semua tagihan santri telah lunas.</div>`;
            return;
        }

        let desktopHtml = '';
        let mobileHtml = '';

        list.forEach((st, idx) => {
            const rincianHtml = (st.items || []).map(it => `
                <div class="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span>${escapeHtml(it.namaPos)} (${escapeHtml(it.periode)}):</span>
                    <span class="font-bold text-slate-800 dark:text-slate-100 ml-2">${formatRupiah(it.sisa)}</span>
                </div>
            `).join('');

            const waBtn = st.waLink ? `
                <a href="${st.waLink}" target="_blank"
                    class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold transition inline-flex items-center gap-1.5 shadow-xs active:scale-95">
                    <i class="fa-brands fa-whatsapp text-sm"></i>
                    <span>Kirim WA</span>
                </a>
            ` : `<span class="text-[10px] text-slate-400 italic">No WA belum ada</span>`;

            desktopHtml += `
                <tr class="border-b border-slate-100 dark:border-[#253447] hover:bg-slate-50/50 dark:hover:bg-[#182332] transition">
                    <td class="py-3 px-3 text-center text-slate-400 font-medium">${idx + 1}</td>
                    <td class="py-3 px-3">
                        <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(st.studentName)}</div>
                        <div class="text-[10px] text-slate-400 font-mono">ID: ${escapeHtml(st.studentId)}</div>
                    </td>
                    <td class="py-3 px-3">
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-[#1c2836] text-slate-700 dark:text-slate-300">${escapeHtml(st.program)}</span>
                    </td>
                    <td class="py-3 px-3 font-mono text-slate-600 dark:text-slate-300">
                        ${escapeHtml(st.phone || '-')}
                    </td>
                    <td class="py-3 px-3 max-w-xs space-y-0.5">${rincianHtml}</td>
                    <td class="py-3 px-3 font-bold text-rose-600 dark:text-rose-400">
                        ${formatRupiah(st.totalTunggakan)}
                    </td>
                    <td class="py-3 px-3 text-right">${waBtn}</td>
                </tr>
            `;

            mobileHtml += `
                <div class="bg-white dark:bg-[#15202d] p-3.5 rounded-2xl border border-slate-100 dark:border-[#253447] shadow-xs space-y-2.5">
                    <div class="flex items-center justify-between">
                        <div>
                            <h4 class="font-bold text-xs text-slate-800 dark:text-slate-100">${escapeHtml(st.studentName)}</h4>
                            <span class="text-[10px] text-slate-400">${escapeHtml(st.program)} • ${escapeHtml(st.phone || 'Tanpa No. WA')}</span>
                        </div>
                        <div class="font-bold text-rose-600 dark:text-rose-400 text-xs">${formatRupiah(st.totalTunggakan)}</div>
                    </div>
                    <div class="p-2.5 bg-slate-50 dark:bg-[#182332] rounded-xl space-y-1 text-xs">
                        ${rincianHtml}
                    </div>
                    <div class="flex justify-end pt-1">
                        ${waBtn}
                    </div>
                </div>
            `;
        });

        if (tbody) tbody.innerHTML = desktopHtml;
        if (mobileContainer) mobileContainer.innerHTML = mobileHtml;

    } catch (e) {
        console.error("[LOAD BROADCAST ERROR]", e);
        if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-rose-500 text-xs">Gagal memuat broadcast: ${e.message}</td></tr>`;
    }
}
window.loadBroadcastTagihanData = loadBroadcastTagihanData;


// ====================================================================
// SUB-MODUL EXECUTIVE FINANCIAL ANALYTICS
// ====================================================================

async function loadExecutiveAnalyticsData() {
    try {
        if (typeof showToast === 'function') showToast("⏳ Mengkalkulasi analitik keuangan pesantren...");
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.getExecutiveAnalytics", { token });

        if (res && res.success) {
            renderExecutiveAnalytics(res);
            if (typeof showToast === 'function') showToast("✅ Analitik eksekutif berhasil dimuat.");
        } else {
            alert("Gagal memuat analitik: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        console.error("[LOAD EXECUTIVE ANALYTICS ERROR]", e);
        alert("Error: " + e.message);
    }
}
window.loadExecutiveAnalyticsData = loadExecutiveAnalyticsData;

function renderExecutiveAnalytics(data) {
    const health = data.financialHealth || {};
    const aging = data.agingPiutang || {};
    const kat = aging.kategori || {};

    // 1. KPI Cards
    const elFlow = document.getElementById('analytics-stat-net-flow');
    const elRate = document.getElementById('analytics-stat-collection-rate');
    const elRunway = document.getElementById('analytics-stat-runway');
    const elTab = document.getElementById('analytics-stat-tabungan');

    if (elFlow) {
        const net = Number(health.surplusDefisit) || 0;
        if (net >= 0) {
            elFlow.innerText = `+${formatRupiah(net)}`;
            elFlow.className = "text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 mt-0.5";
        } else {
            elFlow.innerText = `-${formatRupiah(Math.abs(net))}`;
            elFlow.className = "text-sm sm:text-base font-black text-rose-600 dark:text-rose-400 mt-0.5";
        }
    }

    if (elRate) elRate.innerText = `${health.collectionRate || 100}%`;
    if (elRunway) elRunway.innerText = `${health.runwayBulan} Bulan`;
    if (elTab) elTab.innerText = formatRupiah(health.totalDanaTabunganMengendap || 0);

    // 2. Aging Piutang
    const elTotPiutang = document.getElementById('analytics-aging-total-piutang');
    if (elTotPiutang) elTotPiutang.innerText = formatRupiah(aging.totalPiutang || 0);

    const l = kat.lancar || { count: 0, nominal: 0 };
    const p = kat.perhatian || { count: 0, nominal: 0 };
    const kl = kat.kurangLancar || { count: 0, nominal: 0 };
    const m = kat.macet || { count: 0, nominal: 0 };

    const cLancar = document.getElementById('aging-count-lancar');
    const nLancar = document.getElementById('aging-nom-lancar');
    if (cLancar) cLancar.innerText = `${l.count} Tagihan`;
    if (nLancar) nLancar.innerText = formatRupiah(l.nominal);

    const cPerhatian = document.getElementById('aging-count-perhatian');
    const nPerhatian = document.getElementById('aging-nom-perhatian');
    if (cPerhatian) cPerhatian.innerText = `${p.count} Tagihan`;
    if (nPerhatian) nPerhatian.innerText = formatRupiah(p.nominal);

    const cKurang = document.getElementById('aging-count-kurang-lancar');
    const nKurang = document.getElementById('aging-nom-kurang-lancar');
    if (cKurang) cKurang.innerText = `${kl.count} Tagihan`;
    if (nKurang) nKurang.innerText = formatRupiah(kl.nominal);

    const cMacet = document.getElementById('aging-count-macet');
    const nMacet = document.getElementById('aging-nom-macet');
    if (cMacet) cMacet.innerText = `${m.count} Tagihan`;
    if (nMacet) nMacet.innerText = formatRupiah(m.nominal);
}
window.renderExecutiveAnalytics = renderExecutiveAnalytics;


