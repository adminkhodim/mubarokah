// ====================================================================
// SUB-MODUL PORTAL TAGIHAN MANDIRI WALI SANTRI
// ====================================================================

let portalActiveStudent = null;
let portalSelectedTagihan = {};
let portalBuktiBase64 = '';

/**
 * Buka Modal Portal Tagihan Mandiri Wali Santri
 */
function openPortalWaliTagihanModal(targetStudentId) {
    const modal = document.getElementById('modal-portal-wali-tagihan');
    if (!modal) return;

    // 1. Ambil daftar santri binaan akun wali (dari session/localStorage atau ASNIdentity)
    let students = [];
    try {
        const raw = sessionStorage.getItem('mubarokah_parent_students') || localStorage.getItem('mubarokah_parent_students');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) students = parsed;
        }
    } catch (e) {}

    if (students.length === 0 && typeof ASNIdentity !== 'undefined' && Array.isArray(ASNIdentity.students) && ASNIdentity.students.length > 0) {
        students = ASNIdentity.students;
    }

    if (students.length === 0 && ASNKeuangan.data && Array.isArray(ASNKeuangan.data.students) && ASNKeuangan.data.students.length > 0) {
        students = ASNKeuangan.data.students;
    }

    if (students.length === 0 && typeof window !== 'undefined' && Array.isArray(window.adminStudentsData) && window.adminStudentsData.length > 0) {
        students = window.adminStudentsData;
    }

    // Normalisasi struktur data santri agar id dan name selalu konsisten
    const normalizedStudents = students.map(s => ({
        id: s.studentId || s.student_id || s.id || s.nis,
        studentId: s.studentId || s.student_id || s.id || s.nis,
        name: s.name || s.nama || 'Santri',
        nis: s.nis || s.nisn || '',
        program: s.program || 'Tahfidz Al-Qur\'an',
        photoUrl: s.photoUrl || s.photo_url || ''
    }));

    let activeSt = null;
    if (targetStudentId) {
        activeSt = normalizedStudents.find(s => String(s.id).trim() === String(targetStudentId).trim() || String(s.nis).trim() === String(targetStudentId).trim());
    }

    if (!activeSt && normalizedStudents.length > 0) {
        activeSt = normalizedStudents[0];
    }

    if (!activeSt) {
        activeSt = {
            id: targetStudentId || 'STD_001',
            studentId: targetStudentId || 'STD_001',
            name: 'Putra/Putri Santri',
            nis: '-',
            program: 'Santri Aktif'
        };
    }

    portalActiveStudent = activeSt;
    portalSelectedTagihan = {};
    portalBuktiBase64 = '';

    // Isi Header Modal
    const nameEl = document.getElementById('portal-wali-student-name');
    const infoEl = document.getElementById('portal-wali-student-info');
    if (nameEl) nameEl.innerText = activeSt.name;
    if (infoEl) infoEl.innerText = `NIS: ${activeSt.nis || '-'} • Program: ${activeSt.program || 'Santri Aktif'}`;

    // Selector jika banyak santri
    const selWrap = document.getElementById('portal-wali-student-selector-wrap');
    const selEl = document.getElementById('portal-wali-student-select');
    if (selWrap && selEl && normalizedStudents.length > 1) {
        selWrap.classList.remove('hidden');
        selEl.innerHTML = normalizedStudents.map(s => `<option value="${escapeHtml(s.id)}" ${String(s.id).trim() === String(activeSt.id).trim() ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.program || 'Santri')})</option>`).join('');
    } else if (selWrap) {
        selWrap.classList.add('hidden');
    }

    // Render Checklist Tagihan Santri Aktif
    renderPortalWaliTagihanChecklist(activeSt.id);

    // Render Riwayat Kuitansi Santri Aktif
    renderPortalWaliRiwayatKuitansi(activeSt.id);

    // Reset Opsi Top Up Uang Saku & Tabungan
    portalTopupNominal = 0;
    const topupToggle = document.getElementById('portal-topup-tabungan-toggle');
    if (topupToggle) topupToggle.checked = false;
    const topupPanel = document.getElementById('portal-topup-tabungan-panel');
    if (topupPanel) topupPanel.classList.add('hidden');
    const topupInput = document.getElementById('portal-topup-nominal-input');
    if (topupInput) topupInput.value = '';

    const saldoInfoEl = document.getElementById('portal-wali-saldo-tabungan-info');
    if (saldoInfoEl) {
        let curSaldo = 0;
        if (ASNTabunganData && Array.isArray(ASNTabunganData.accounts)) {
            const acc = ASNTabunganData.accounts.find(a => String(a.studentId).trim() === String(activeSt.id).trim());
            if (acc) curSaldo = acc.saldo || 0;
        }
        saldoInfoEl.innerText = `Saldo saat ini: ${formatRupiah(curSaldo)}`;
    }

    // Reset Form Upload Bukti
    const fileInp = document.getElementById('portal-transfer-bukti-file');
    const prevWrap = document.getElementById('portal-bukti-preview-wrap');
    const senderInp = document.getElementById('portal-transfer-nama-pengirim');
    if (fileInp) fileInp.value = '';
    if (prevWrap) prevWrap.classList.add('hidden');
    if (senderInp) senderInp.value = '';

    switchPortalWaliTab('tagihan');
    modal.classList.remove('hidden');
}
window.openPortalWaliTagihanModal = openPortalWaliTagihanModal;

function closePortalWaliTagihanModal() {
    const modal = document.getElementById('modal-portal-wali-tagihan');
    if (modal) modal.classList.add('hidden');
}
window.closePortalWaliTagihanModal = closePortalWaliTagihanModal;

function onSelectPortalWaliStudent(studentId) {
    openPortalWaliTagihanModal(studentId);
}
window.onSelectPortalWaliStudent = onSelectPortalWaliStudent;

function switchPortalWaliTab(subTab) {
    const btnTagihan = document.getElementById('tab-portal-tagihan');
    const btnRiwayat = document.getElementById('tab-portal-riwayat');
    const viewTagihan = document.getElementById('portal-view-tagihan');
    const viewRiwayat = document.getElementById('portal-view-riwayat');
    const submitBtn = document.getElementById('btn-submit-portal-transfer');

    if (subTab === 'tagihan') {
        if (btnTagihan) btnTagihan.className = "px-3 py-1.5 rounded-xl font-bold transition bg-emerald-600 text-white text-xs";
        if (btnRiwayat) btnRiwayat.className = "px-3 py-1.5 rounded-xl font-bold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1c2836] text-xs";
        if (viewTagihan) viewTagihan.classList.remove('hidden');
        if (viewRiwayat) viewRiwayat.classList.add('hidden');
        if (submitBtn) submitBtn.classList.remove('hidden');
    } else {
        if (btnRiwayat) btnRiwayat.className = "px-3 py-1.5 rounded-xl font-bold transition bg-emerald-600 text-white text-xs";
        if (btnTagihan) btnTagihan.className = "px-3 py-1.5 rounded-xl font-bold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1c2836] text-xs";
        if (viewRiwayat) viewRiwayat.classList.remove('hidden');
        if (viewTagihan) viewTagihan.classList.add('hidden');
        if (submitBtn) submitBtn.classList.add('hidden');
    }
}
window.switchPortalWaliTab = switchPortalWaliTab;

async function renderPortalWaliTagihanChecklist(studentId) {
    const container = document.getElementById('portal-tagihan-checklist-container');
    if (!container) return;

    container.innerHTML = `
        <div class="p-4 text-center text-slate-400 text-xs">
            <i class="fa-solid fa-circle-notch fa-spin text-emerald-600 mr-1.5"></i>
            Memuat tagihan ananda...
        </div>
    `;

    let myTagihan = [];
    const allTagihan = (ASNKeuangan.data && ASNKeuangan.data.tagihanList) || [];
    myTagihan = allTagihan.filter(t => String(t.studentId).trim() === String(studentId).trim() && String(t.status).toUpperCase() !== 'LUNAS');

    // Jika belum ada di memori lokal, panggil API khusus studentBilling langsung
    if (myTagihan.length === 0) {
        try {
            const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || 
                          sessionStorage.getItem('mubarokah_parent_token') || "";
            let res;
            try {
                res = await apiPost("keuangan.studentBilling", { studentId: studentId, token: token });
            } catch (ePost) {
                res = await apiGet("keuangan.studentBilling", { studentId: studentId, token: token });
            }

            if (res && (res.success || res.status === "success") && Array.isArray(res.tagihanList)) {
                myTagihan = res.tagihanList.filter(t => String(t.status).toUpperCase() !== 'LUNAS');
                if (!ASNKeuangan.data) ASNKeuangan.data = {};
                if (!Array.isArray(ASNKeuangan.data.tagihanList)) ASNKeuangan.data.tagihanList = [];
                res.tagihanList.forEach(item => {
                    const exists = ASNKeuangan.data.tagihanList.find(x => x.tagihanId === item.tagihanId);
                    if (!exists) ASNKeuangan.data.tagihanList.push(item);
                });
            }
        } catch (err) {
            console.warn("[PORTAL WALI] Fetch student billing:", err);
        }
    }

    if (myTagihan.length === 0) {
        container.innerHTML = `<div class="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl text-center text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200/60"><i class="fa-solid fa-circle-check text-base mb-1 block"></i>Alhamdulillah! Tidak ada tunggakan tagihan untuk ananda saat ini.</div>`;
        updatePortalTotalDisplay();
        return;
    }

    portalSelectedTagihan = {};
    let html = '';
    myTagihan.forEach(t => {
        // Default: pilih semua tagihan yang belum lunas
        portalSelectedTagihan[t.tagihanId] = t.sisaTagihan;
        html += `
            <label class="p-3 bg-white dark:bg-[#1c2836] rounded-xl border border-slate-200 dark:border-[#253447] flex items-center justify-between gap-3 cursor-pointer hover:border-emerald-400 transition">
                <div class="flex items-center space-x-2.5">
                    <input type="checkbox" checked onchange="togglePortalTagihanItem('${escapeHtml(t.tagihanId)}', ${t.sisaTagihan}, this.checked)"
                        class="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500 border-slate-300">
                    <div>
                        <div class="font-bold text-xs text-slate-800 dark:text-slate-100">${escapeHtml(t.namaPos)}</div>
                        <div class="text-[10px] text-slate-400">Periode: ${escapeHtml(t.periode || '-')}</div>
                    </div>
                </div>
                <div class="text-right">
                    <div class="font-bold text-xs text-rose-600 dark:text-rose-400">${formatRupiah(t.sisaTagihan)}</div>
                    <span class="text-[9px] text-slate-400 block">${t.nominalTerbayar > 0 ? 'Cicilan' : 'Belum Bayar'}</span>
                </div>
            </label>
        `;
    });

    container.innerHTML = html;
    updatePortalTotalDisplay();
}

function togglePortalTagihanItem(tagihanId, sisaNominal, isChecked) {
    if (isChecked) {
        portalSelectedTagihan[tagihanId] = sisaNominal;
    } else {
        delete portalSelectedTagihan[tagihanId];
    }
    updatePortalTotalDisplay();
}
window.togglePortalTagihanItem = togglePortalTagihanItem;

function selectAllPortalTagihan(selectAll) {
    const checkboxes = document.querySelectorAll('#portal-tagihan-checklist-container input[type="checkbox"]');
    checkboxes.forEach(cb => {
        cb.checked = selectAll;
        cb.dispatchEvent(new Event('change'));
    });
}
window.selectAllPortalTagihan = selectAllPortalTagihan;

let portalTopupNominal = 0;

function togglePortalWaliTopup(isChecked) {
    const panel = document.getElementById('portal-topup-tabungan-panel');
    const input = document.getElementById('portal-topup-nominal-input');
    if (isChecked) {
        if (panel) panel.classList.remove('hidden');
        if (!portalTopupNominal || portalTopupNominal <= 0) {
            portalTopupNominal = 50000;
            if (input) input.value = 50000;
        }
    } else {
        if (panel) panel.classList.add('hidden');
        portalTopupNominal = 0;
        if (input) input.value = '';
    }
    updatePortalTotalDisplay();
}
window.togglePortalWaliTopup = togglePortalWaliTopup;

function setPortalTopupPreset(nominal) {
    portalTopupNominal = Number(nominal) || 0;
    const input = document.getElementById('portal-topup-nominal-input');
    if (input) input.value = nominal;
    updatePortalTotalDisplay();
}
window.setPortalTopupPreset = setPortalTopupPreset;

function onPortalTopupNominalChanged(val) {
    portalTopupNominal = Math.max(0, Number(val) || 0);
    updatePortalTotalDisplay();
}
window.onPortalTopupNominalChanged = onPortalTopupNominalChanged;

function updatePortalTotalDisplay() {
    const totalEl = document.getElementById('portal-total-bayar-display');
    const countEl = document.getElementById('portal-item-count-display');
    const breakdownEl = document.getElementById('portal-breakdown-display');
    const midtransBtnLabel = document.getElementById('btn-portal-midtrans-label');
    const keys = Object.keys(portalSelectedTagihan);
    const tagihanSum = keys.reduce((acc, k) => acc + (Number(portalSelectedTagihan[k]) || 0), 0);
    const topupSum = Number(portalTopupNominal) || 0;
    const grandTotal = tagihanSum + topupSum;

    if (totalEl) totalEl.innerText = formatRupiah(grandTotal);

    let countText = `${keys.length} pos dipilih`;
    if (topupSum > 0) {
        countText = keys.length > 0 ? `${keys.length} tagihan + Uang Saku` : `Top Up Uang Saku Saja`;
    }
    if (countEl) countEl.innerText = countText;

    if (breakdownEl) {
        if (topupSum > 0) {
            breakdownEl.classList.remove('hidden');
            breakdownEl.innerText = `Tagihan: ${formatRupiah(tagihanSum)} • Uang Saku: ${formatRupiah(topupSum)}`;
        } else {
            breakdownEl.classList.add('hidden');
        }
    }

    if (midtransBtnLabel) {
        if (grandTotal > 0) {
            midtransBtnLabel.innerText = `Bayar ${formatRupiah(grandTotal)} via Midtrans`;
        } else {
            midtransBtnLabel.innerText = `Pilih Pos Tagihan / Top Up`;
        }
    }
}

async function payPortalWaliMidtrans() {
    if (!portalActiveStudent) {
        alert("Pilih data santri terlebih dahulu.");
        return;
    }

    const tagihanIds = Object.keys(portalSelectedTagihan);
    const tagihanTotal = tagihanIds.reduce((acc, k) => acc + (Number(portalSelectedTagihan[k]) || 0), 0);
    const topupTotal = Number(portalTopupNominal) || 0;
    const grandTotal = tagihanTotal + topupTotal;

    if (grandTotal <= 0) {
        alert("Silakan centang minimal 1 pos tagihan atau tentukan nominal top up uang saku.");
        return;
    }

    const allTagihan = (ASNKeuangan.data && ASNKeuangan.data.tagihanList) || [];
    const items = [];

    tagihanIds.forEach(id => {
        const found = allTagihan.find(t => String(t.tagihanId).trim() === String(id).trim()) || {};
        const nom = Number(portalSelectedTagihan[id]) || 0;
        if (nom > 0) {
            items.push({
                tagihanId: id,
                posName: found.namaPos || "Tagihan Pesantren",
                periode: found.periode || "",
                bayarNominal: nom
            });
        }
    });

    if (topupTotal > 0) {
        items.push({
            tagihanId: "TOPUP_TABUNGAN",
            posName: `Uang Saku & Tabungan (${portalActiveStudent.name})`,
            periode: "",
            bayarNominal: topupTotal
        });
    }

    let parentEmail = "wali@mubarokah.my.id";
    let parentPhone = "081234567890";
    try {
        const rawUser = sessionStorage.getItem('mubarokah_parent_user') || localStorage.getItem('mubarokah_parent_user');
        if (rawUser) {
            const u = JSON.parse(rawUser);
            if (u.email) parentEmail = u.email;
            if (u.phone || u.telepon || u.noHp) parentPhone = u.phone || u.telepon || u.noHp;
        }
    } catch (e) {}

    const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || 
                  sessionStorage.getItem('mubarokah_parent_token') || "";

    const snapPayload = {
        token: token,
        studentId: portalActiveStudent.id,
        studentName: portalActiveStudent.name,
        nis: portalActiveStudent.nis || "",
        email: parentEmail,
        phone: parentPhone,
        items: items
    };

    const btn = document.getElementById('btn-portal-midtrans-pay');
    const label = document.getElementById('btn-portal-midtrans-label');
    let origLabel = label ? label.innerHTML : 'Bayar Sekarang via Midtrans';

    if (btn) btn.disabled = true;
    if (label) label.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Menghubungkan Midtrans...';

    try {
        let snapRes;
        try {
            snapRes = await apiPost("createMidtransSnapToken", snapPayload);
        } catch (ePost) {
            snapRes = await apiPost("keuangan.createMidtransToken", snapPayload);
        }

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
                        console.log("[PORTAL MIDTRANS SUCCESS]", result);
                        alert("Alhamdulillah! Pembayaran berhasil diselesaikan via Midtrans.\nStatus tagihan otomatis lunas dan saldo uang saku santri bertambah.");
                        if (typeof loadAdminKeuanganData === 'function') loadAdminKeuanganData(true);
                        if (typeof loadTabunganDashboardData === 'function') loadTabunganDashboardData(true);
                        renderPortalWaliTagihanChecklist(portalActiveStudent.id);
                        renderPortalWaliRiwayatKuitansi(portalActiveStudent.id);
                        switchPortalWaliTab('riwayat');
                    },
                    onPending: function(result) {
                        console.log("[PORTAL MIDTRANS PENDING]", result);
                        alert("⏳ Menunggu pembayaran. Silakan selesaikan pembayaran sesuai petunjuk (kode Virtual Account / QRIS yang tertera).\nSetelah pembayaran berhasil, tagihan dan uang saku akan otomatis terproses.");
                    },
                    onError: function(result) {
                        console.error("[PORTAL MIDTRANS ERROR]", result);
                        alert("❌ Pembayaran Midtrans mengalami kendala atau gagal.");
                    },
                    onClose: function() {
                        console.log("[PORTAL MIDTRANS CLOSED]");
                    }
                });
            } else if (snapRes.redirect_url) {
                window.open(snapRes.redirect_url, '_blank');
            } else {
                alert("Token Midtrans berhasil dibuat: " + snapRes.token);
            }
        } else {
            alert("Gagal memanggil Midtrans: " + ((snapRes && snapRes.message) || "Koneksi gateway gagal"));
        }
    } catch (err) {
        console.error("[PORTAL MIDTRANS ERROR]", err);
        alert("Kendala pembayaran Midtrans: " + err.message);
    } finally {
        if (btn) btn.disabled = false;
        if (label) label.innerHTML = origLabel;
    }
}
window.payPortalWaliMidtrans = payPortalWaliMidtrans;

function renderPortalWaliRiwayatKuitansi(studentId) {
    const container = document.getElementById('portal-riwayat-transaksi-list');
    if (!container) return;

    const allTrx = ASNKeuangan.data.recentTransactions || [];
    const myTrx = allTrx.filter(t => String(t.studentId).trim() === String(studentId).trim());

    if (myTrx.length === 0) {
        container.innerHTML = `<div class="p-6 bg-slate-50 dark:bg-[#1c2836] rounded-xl text-center text-slate-400 text-xs">Belum ada riwayat transaksi pembayaran kasir.</div>`;
        return;
    }

    container.innerHTML = myTrx.map(trx => `
        <div class="p-3 bg-white dark:bg-[#1c2836] rounded-xl border border-slate-200 dark:border-[#253447] flex items-center justify-between gap-3">
            <div>
                <span class="font-mono text-[10px] font-bold text-emerald-600 block">${escapeHtml(trx.noKuitansi)}</span>
                <h5 class="font-bold text-xs text-slate-800 dark:text-slate-100">${escapeHtml(trx.studentName)}</h5>
                <span class="text-[10px] text-slate-400">${escapeHtml(trx.tanggalBayar)} • ${escapeHtml(trx.metodeBayar)}</span>
            </div>
            <div class="text-right flex flex-col items-end space-y-1">
                <div class="font-bold text-xs text-emerald-600 dark:text-emerald-400">${formatRupiah(trx.nominalTotal)}</div>
                <button type="button" onclick="openKuitansiModal(${JSON.stringify(trx).replace(/"/g, '&quot;')})"
                    class="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 rounded-lg text-[10px] font-bold transition flex items-center gap-1">
                    <i class="fa-solid fa-receipt text-xs"></i>
                    <span>Kuitansi</span>
                </button>
            </div>
        </div>
    `).join('');
}

function copyRekeningNumber(rek) {
    if (!rek) return;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(rek);
        if (typeof showToast === 'function') showToast(`✅ Nomor rekening ${rek} berhasil disalin.`);
        else alert(`Nomor rekening ${rek} berhasil disalin.`);
    } else {
        prompt("Salin nomor rekening:", rek);
    }
}
window.copyRekeningNumber = copyRekeningNumber;

function onPortalBuktiFileSelected(input) {
    const file = input && input.files && input.files[0];
    const previewWrap = document.getElementById('portal-bukti-preview-wrap');
    const previewImg = document.getElementById('portal-bukti-img-preview');

    if (!file) {
        portalBuktiBase64 = '';
        if (previewWrap) previewWrap.classList.add('hidden');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        portalBuktiBase64 = e.target.result;
        if (previewImg) previewImg.src = portalBuktiBase64;
        if (previewWrap) previewWrap.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}
window.onPortalBuktiFileSelected = onPortalBuktiFileSelected;

async function submitPortalWaliTransfer() {
    if (!portalActiveStudent) {
        alert("Pilih data santri terlebih dahulu.");
        return;
    }

    const tagihanIds = Object.keys(portalSelectedTagihan);
    const tagihanTotal = tagihanIds.reduce((acc, k) => acc + (Number(portalSelectedTagihan[k]) || 0), 0);
    const topupTotal = Number(portalTopupNominal) || 0;
    const nominalTotal = tagihanTotal + topupTotal;

    if (nominalTotal <= 0) {
        alert("Silakan pilih minimal 1 pos tagihan atau tentukan nominal top up uang saku.");
        return;
    }

    const bankTujuan = document.getElementById('portal-transfer-bank-tujuan')?.value || 'BSI';
    const namaPengirim = document.getElementById('portal-transfer-nama-pengirim')?.value.trim();

    if (!namaPengirim) {
        alert("Nama pemilik rekening pengirim wajib diisi agar bendahara mudah memverifikasi.");
        document.getElementById('portal-transfer-nama-pengirim')?.focus();
        return;
    }

    if (!portalBuktiBase64) {
        alert("Silakan unggah foto bukti transfer (screenshot transfer / struk ATM).");
        return;
    }

    const submitBtn = document.getElementById('btn-submit-portal-transfer');
    let origText = '';
    if (submitBtn) {
        origText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Mengirim...';
    }

    try {
        const payload = {
            studentId: portalActiveStudent.id,
            studentName: portalActiveStudent.name,
            tagihanIds: tagihanIds,
            topupNominal: topupTotal,
            nominalTransfer: nominalTotal,
            bankTujuan: bankTujuan,
            namaPengirim: namaPengirim,
            tanggalTransfer: new Date().toISOString().substring(0, 10),
            buktiTransferUrl: portalBuktiBase64
        };

        const res = await apiPost("keuangan.submitKonfirmasiTransfer", payload);
        if (res && res.success) {
            alert(`Alhamdulillah! ${res.message}\nBendahara pesantren akan memverifikasi mutasi bank dan menerbitkan kuitansi resmi.`);
            closePortalWaliTagihanModal();
            loadAdminKeuanganData(true);
        } else {
            alert("Gagal mengirim konfirmasi transfer: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        console.error("[SUBMIT PORTAL TRANSFER ERROR]", e);
        alert("Error: " + e.message);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origText;
        }
    }
}
window.submitPortalWaliTransfer = submitPortalWaliTransfer;

// ====================================================================
// FASE 4: SMART PESANTREN, TABUNGAN UANG SAKU, CASHLESS & ANALYTICS
// ====================================================================

let ASNTabunganData = {
    summary: {},
    accounts: [],
    recentMutasi: []
};

let kantinActiveStudent = null;

/**
 * Muat Data Dashboard Tabungan & Uang Saku Santri
 */
async function loadTabunganDashboardData(forceRefresh) {
    const tbody = document.getElementById('keuangan-tabungan-table-body');
    const mobileContainer = document.getElementById('keuangan-tabungan-mobile-list');
    const mutasiTbody = document.getElementById('keuangan-tabungan-mutasi-table-body');

    if (tbody && (!ASNTabunganData.accounts || ASNTabunganData.accounts.length === 0)) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-slate-400 text-xs"><i class="fa-solid fa-spinner fa-spin mr-1"></i> Memuat rekening tabungan santri...</td></tr>`;
    }

    try {
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.getTabunganDashboard", { token });

        if (res && res.success) {
            ASNTabunganData = res;
            renderTabunganDashboard(res);
            if (forceRefresh && typeof showToast === 'function') {
                showToast("✅ Data Tabungan Santri berhasil diperbarui.");
            }
        } else {
            console.warn("Gagal memuat data tabungan:", res);
        }
    } catch (e) {
        console.error("[LOAD TABUNGAN ERROR]", e);
        if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="py-6 text-center text-rose-500 text-xs">Gagal memuat tabungan: ${e.message}</td></tr>`;
    }
}
window.loadTabunganDashboardData = loadTabunganDashboardData;

/**
 * Render Kartu Statistik dan Tabel Tabungan Santri
 */
function renderTabunganDashboard(data) {
    const sum = data.summary || {};
    const accounts = data.accounts || [];
    const mutasi = data.recentMutasi || [];

    // 1. Update 4 Stat Cards
    const elSaldo = document.getElementById('tabungan-stat-total-saldo');
    const elTopup = document.getElementById('tabungan-stat-total-topup');
    const elJajan = document.getElementById('tabungan-stat-total-jajan');
    const elTarik = document.getElementById('tabungan-stat-total-tarik');

    if (elSaldo) elSaldo.innerText = formatRupiah(sum.totalSaldoMengendap || 0);
    if (elTopup) elTopup.innerText = formatRupiah(sum.totalTopupBulanIni || 0);
    if (elJajan) elJajan.innerText = formatRupiah(sum.totalJajanBulanIni || 0);
    if (elTarik) elTarik.innerText = formatRupiah(sum.totalTarikBulanIni || 0);

    // 2. Render Tabel Rekening Santri (Desktop & Mobile)
    renderTabunganAccountsTable(accounts);

    // 3. Render Log Mutasi
    const mutasiTbody = document.getElementById('keuangan-tabungan-mutasi-table-body');
    if (mutasiTbody) {
        if (mutasi.length === 0) {
            mutasiTbody.innerHTML = `<tr><td colspan="7" class="py-4 text-center text-slate-400 text-xs">Belum ada riwayat mutasi uang saku.</td></tr>`;
        } else {
            mutasiTbody.innerHTML = mutasi.map(m => {
                let badgeClass = "bg-slate-100 text-slate-700";
                let sign = "+";
                let nomColor = "text-emerald-600";

                if (m.jenisMutasi === "TOPUP") {
                    badgeClass = "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";
                    sign = "+";
                    nomColor = "text-emerald-600 dark:text-emerald-400";
                } else if (m.jenisMutasi === "JAJAN_KANTIN") {
                    badgeClass = "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300";
                    sign = "-";
                    nomColor = "text-indigo-600 dark:text-indigo-400";
                } else if (m.jenisMutasi === "TARIK_TUNAI") {
                    badgeClass = "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300";
                    sign = "-";
                    nomColor = "text-amber-600 dark:text-amber-400";
                }

                return `
                    <tr class="border-b border-slate-100 dark:border-[#253447] hover:bg-slate-50/50 dark:hover:bg-[#182332]">
                        <td class="py-2.5 px-2 font-mono text-[10px] font-bold text-slate-500">${escapeHtml(m.mutasiId)}</td>
                        <td class="py-2.5 px-2 font-bold text-slate-800 dark:text-slate-100">${escapeHtml(m.studentName)}</td>
                        <td class="py-2.5 px-2"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${badgeClass}">${escapeHtml(m.jenisMutasi)}</span></td>
                        <td class="py-2.5 px-2 font-bold ${nomColor}">${sign}${formatRupiah(m.nominal)}</td>
                        <td class="py-2.5 px-2 font-bold text-slate-700 dark:text-slate-300">${formatRupiah(m.saldoSesudah)}</td>
                        <td class="py-2.5 px-2 text-slate-500 text-[11px] truncate max-w-xs" title="${escapeHtml(m.keterangan)}">${escapeHtml(m.keterangan)}</td>
                        <td class="py-2.5 px-2 text-right text-[10px] text-slate-400">${escapeHtml(m.createdAt.substring(0, 16).replace("T", " "))}</td>
                    </tr>
                `;
            }).join('');
        }
    }
}

function renderTabunganAccountsTable(accounts) {
    const tbody = document.getElementById('keuangan-tabungan-table-body');
    const mobileContainer = document.getElementById('keuangan-tabungan-mobile-list');

    if (!tbody && !mobileContainer) return;

    if (!accounts || accounts.length === 0) {
        const emptyMsg = `<tr><td colspan="8" class="py-6 text-center text-slate-400 text-xs">Belum ada akun tabungan santri.</td></tr>`;
        if (tbody) tbody.innerHTML = emptyMsg;
        if (mobileContainer) mobileContainer.innerHTML = `<div class="p-6 bg-white dark:bg-[#15202d] rounded-2xl text-center text-slate-400 text-xs border border-slate-100 dark:border-[#253447]">Belum ada akun tabungan santri.</div>`;
        return;
    }

    let desktopHtml = '';
    let mobileHtml = '';

    accounts.forEach((acc, idx) => {
        const isLocked = acc.isLocked;
        const lockBadge = isLocked ? `
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200">
                <i class="fa-solid fa-lock mr-1"></i>Dibekukan
            </span>
        ` : `
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200">
                <i class="fa-solid fa-check mr-1"></i>Aktif
            </span>
        `;

        const sisaLimit = Math.max(0, acc.limitHarian - acc.totalJajanHariIni);

        desktopHtml += `
            <tr class="border-b border-slate-100 dark:border-[#253447] hover:bg-slate-50/50 dark:hover:bg-[#182332] transition">
                <td class="py-3 px-3 text-center text-slate-400 font-medium">${idx + 1}</td>
                <td class="py-3 px-3">
                    <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(acc.studentName)}</div>
                    <div class="text-[10px] text-slate-400 font-mono">ID: ${escapeHtml(acc.studentId)}</div>
                </td>
                <td class="py-3 px-3">
                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-[#1c2836] text-slate-700 dark:text-slate-300">${escapeHtml(acc.program)}</span>
                </td>
                <td class="py-3 px-3 font-black text-emerald-600 dark:text-emerald-400 text-xs">
                    ${formatRupiah(acc.saldoTabungan)}
                </td>
                <td class="py-3 px-3 font-semibold text-slate-700 dark:text-slate-200">
                    ${acc.limitHarian > 0 ? formatRupiah(acc.limitHarian) : '<span class="text-slate-400">Tanpa Limit</span>'}
                </td>
                <td class="py-3 px-3">
                    <div class="font-bold text-slate-700 dark:text-slate-200">${formatRupiah(acc.totalJajanHariIni)}</div>
                    <span class="text-[9px] text-slate-400">Sisa limit: ${formatRupiah(sisaLimit)}</span>
                </td>
                <td class="py-3 px-3 text-center">${lockBadge}</td>
                <td class="py-3 px-3 text-right">
                    <div class="flex items-center justify-end space-x-1.5">
                        <button type="button" onclick="openModalTopupTabungan('${escapeHtml(acc.studentId)}')"
                            class="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 rounded-lg text-[10px] font-bold transition flex items-center gap-1" title="Topup">
                            <i class="fa-solid fa-plus"></i> Setor
                        </button>
                        <button type="button" onclick="openModalTarikTabungan('${escapeHtml(acc.studentId)}')"
                            class="px-2 py-1 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 rounded-lg text-[10px] font-bold transition flex items-center gap-1" title="Tarik">
                            <i class="fa-solid fa-minus"></i> Tarik
                        </button>
                        <button type="button" onclick="openModalSetLimitTabungan('${escapeHtml(acc.studentId)}', ${acc.limitHarian}, ${isLocked})"
                            class="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-[#1c2836] text-slate-600 dark:text-slate-300 rounded-lg text-[10px] font-bold transition" title="Atur Limit / Kunci">
                            <i class="fa-solid fa-gear"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;

        mobileHtml += `
            <div class="bg-white dark:bg-[#15202d] p-3.5 rounded-2xl border border-slate-100 dark:border-[#253447] shadow-xs space-y-2.5">
                <div class="flex items-center justify-between">
                    <div>
                        <h4 class="font-bold text-xs text-slate-800 dark:text-slate-100">${escapeHtml(acc.studentName)}</h4>
                        <span class="text-[10px] text-slate-400 font-mono">${escapeHtml(acc.studentId)} • ${escapeHtml(acc.program)}</span>
                    </div>
                    <div>${lockBadge}</div>
                </div>
                <div class="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-[#253447]">
                    <div>
                        <span class="text-[9px] text-slate-400 block">Saldo Uang Saku</span>
                        <div class="font-black text-emerald-600 dark:text-emerald-400 text-sm">${formatRupiah(acc.saldoTabungan)}</div>
                    </div>
                    <div class="text-right">
                        <span class="text-[9px] text-slate-400 block">Jajan Hari Ini</span>
                        <div class="font-bold text-slate-700 dark:text-slate-200">${formatRupiah(acc.totalJajanHariIni)}</div>
                    </div>
                </div>
                <div class="flex items-center justify-end space-x-1.5 pt-1 border-t border-slate-100 dark:border-[#253447]">
                    <button type="button" onclick="openModalTopupTabungan('${escapeHtml(acc.studentId)}')"
                        class="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold">Setor</button>
                    <button type="button" onclick="openModalTarikTabungan('${escapeHtml(acc.studentId)}')"
                        class="px-2.5 py-1 bg-amber-600 text-white rounded-lg text-[11px] font-bold">Tarik</button>
                    <button type="button" onclick="openModalSetLimitTabungan('${escapeHtml(acc.studentId)}', ${acc.limitHarian}, ${isLocked})"
                        class="px-2.5 py-1 bg-slate-100 dark:bg-[#1c2836] text-slate-600 dark:text-slate-300 rounded-lg text-[11px] font-bold">Limit</button>
                </div>
            </div>
        `;
    });

    if (tbody) tbody.innerHTML = desktopHtml;
    if (mobileContainer) mobileContainer.innerHTML = mobileHtml;
}

function filterTabunganSantriTable(query) {
    const q = String(query || "").trim().toLowerCase();
    const all = ASNTabunganData.accounts || [];
    if (!q) {
        renderTabunganAccountsTable(all);
        return;
    }
    const filtered = all.filter(a =>
        a.studentName.toLowerCase().includes(q) ||
        a.studentId.toLowerCase().includes(q) ||
        (a.program && a.program.toLowerCase().includes(q))
    );
    renderTabunganAccountsTable(filtered);
}
window.filterTabunganSantriTable = filterTabunganSantriTable;

// ==================== MODAL TOPUP TABUNGAN ====================

function openModalTopupTabungan(defaultStudentId) {
    const modal = document.getElementById('modal-topup-tabungan');
    const select = document.getElementById('topup-input-student');
    const nominalInp = document.getElementById('topup-input-nominal');
    const catatanInp = document.getElementById('topup-input-catatan');

    if (!modal || !select) return;

    const accounts = ASNTabunganData.accounts || [];
    select.innerHTML = accounts.map(a => `
        <option value="${escapeHtml(a.studentId)}" ${a.studentId === defaultStudentId ? 'selected' : ''}>
            ${escapeHtml(a.studentName)} (${escapeHtml(a.studentId)}) - Saldo: ${formatRupiah(a.saldoTabungan)}
        </option>
    `).join('');

    if (defaultStudentId) {
        select.value = defaultStudentId;
    }

    onTopupStudentSelected(select.value);
    if (nominalInp) nominalInp.value = '';
    if (catatanInp) catatanInp.value = '';

    modal.classList.remove('hidden');
}
window.openModalTopupTabungan = openModalTopupTabungan;

function closeModalTopupTabungan() {
    const modal = document.getElementById('modal-topup-tabungan');
    if (modal) modal.classList.add('hidden');
}
window.closeModalTopupTabungan = closeModalTopupTabungan;

function onTopupStudentSelected(studentId) {
    const el = document.getElementById('topup-student-current-saldo');
    if (!el) return;
    const acc = (ASNTabunganData.accounts || []).find(a => a.studentId === studentId);
    if (acc) {
        el.innerText = `Saldo saat ini: ${formatRupiah(acc.saldoTabungan)}`;
    } else {
        el.innerText = 'Saldo saat ini: Rp 0';
    }
}
window.onTopupStudentSelected = onTopupStudentSelected;

async function submitTopupTabungan() {
    const studentId = document.getElementById('topup-input-student')?.value;
    const nominal = Number(document.getElementById('topup-input-nominal')?.value) || 0;
    const metode = document.getElementById('topup-input-metode')?.value || 'TUNAI';
    const catatan = document.getElementById('topup-input-catatan')?.value.trim();

    if (!studentId) {
        alert("Pilih santri terlebih dahulu.");
        return;
    }
    if (nominal <= 0) {
        alert("Masukkan nominal topup yang valid (minimal Rp 5.000).");
        return;
    }

    const btn = document.getElementById('btn-submit-topup-tabungan');
    let origText = '';
    if (btn) {
        origText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...';
    }

    try {
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";

        // ALUR KHUSUS MIDTRANS PAYMENT GATEWAY
        if (metode === 'MIDTRANS') {
            const student = (ASNTabunganData.accounts || []).find(a => String(a.studentId) === String(studentId)) || {};
            const snapPayload = {
                token: token,
                studentId: studentId,
                studentName: student.studentName || "Santri",
                nis: student.nis || "",
                email: "wali@mubarokah.my.id",
                phone: "081234567890",
                items: [{
                    tagihanId: "TOPUP_TABUNGAN",
                    posName: `Topup Saldo Uang Saku - ${student.studentName || 'Santri'}`,
                    bayarNominal: nominal
                }]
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
                            alert("✅ Topup tabungan via Midtrans berhasil diselesaikan!");
                            closeModalTopupTabungan();
                            loadTabunganDashboardData(true);
                        },
                        onPending: function(result) {
                            alert("⏳ Menunggu pembayaran Midtrans. Saldo akan otomatis bertambah setelah transaksi selesai.");
                            closeModalTopupTabungan();
                        },
                        onError: function(result) {
                            alert("❌ Pembayaran Midtrans gagal atau dibatalkan.");
                        }
                    });
                } else if (snapRes.redirect_url) {
                    window.open(snapRes.redirect_url, '_blank');
                    closeModalTopupTabungan();
                } else {
                    alert("Token Midtrans berhasil dibuat: " + snapRes.token);
                }
                return;
            } else {
                alert("Gagal memanggil Midtrans: " + ((snapRes && snapRes.message) || "Koneksi gateway gagal"));
                return;
            }
        }

        const res = await apiPost("keuangan.topupTabungan", {
            token: token,
            studentId: studentId,
            nominalTopup: nominal,
            metodeBayar: metode,
            catatan: catatan
        });

        if (res && res.success) {
            if (typeof showToast === 'function') showToast(`✅ ${res.message}`);
            else alert(res.message);
            closeModalTopupTabungan();
            loadTabunganDashboardData(true);
        } else {
            alert("Gagal topup: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        console.error("[SUBMIT TOPUP ERROR]", e);
        alert("Error: " + e.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origText;
        }
    }
}
window.submitTopupTabungan = submitTopupTabungan;

// ==================== MODAL TARIK TABUNGAN ====================

function openModalTarikTabungan(defaultStudentId) {
    const modal = document.getElementById('modal-tarik-tabungan');
    const select = document.getElementById('tarik-input-student');
    const nominalInp = document.getElementById('tarik-input-nominal');
    const keperluanInp = document.getElementById('tarik-input-keperluan');

    if (!modal || !select) return;

    const accounts = ASNTabunganData.accounts || [];
    select.innerHTML = accounts.map(a => `
        <option value="${escapeHtml(a.studentId)}" ${a.studentId === defaultStudentId ? 'selected' : ''}>
            ${escapeHtml(a.studentName)} (${escapeHtml(a.studentId)}) - Saldo: ${formatRupiah(a.saldoTabungan)}
        </option>
    `).join('');

    if (defaultStudentId) {
        select.value = defaultStudentId;
    }

    onTarikStudentSelected(select.value);
    if (nominalInp) nominalInp.value = '';
    if (keperluanInp) keperluanInp.value = '';

    modal.classList.remove('hidden');
}
window.openModalTarikTabungan = openModalTarikTabungan;

function closeModalTarikTabungan() {
    const modal = document.getElementById('modal-tarik-tabungan');
    if (modal) modal.classList.add('hidden');
}
window.closeModalTarikTabungan = closeModalTarikTabungan;

function onTarikStudentSelected(studentId) {
    const el = document.getElementById('tarik-student-current-saldo');
    if (!el) return;
    const acc = (ASNTabunganData.accounts || []).find(a => a.studentId === studentId);
    if (acc) {
        el.innerText = `Saldo saat ini: ${formatRupiah(acc.saldoTabungan)}`;
    } else {
        el.innerText = 'Saldo saat ini: Rp 0';
    }
}
window.onTarikStudentSelected = onTarikStudentSelected;

async function submitTarikTabungan() {
    const studentId = document.getElementById('tarik-input-student')?.value;
    const nominal = Number(document.getElementById('tarik-input-nominal')?.value) || 0;
    const keperluan = document.getElementById('tarik-input-keperluan')?.value.trim();

    if (!studentId) {
        alert("Pilih santri terlebih dahulu.");
        return;
    }
    if (nominal <= 0) {
        alert("Masukkan nominal penarikan yang valid.");
        return;
    }
    if (!keperluan) {
        alert("Tuliskan keperluan penarikan uang saku santri.");
        return;
    }

    const btn = document.getElementById('btn-submit-tarik-tabungan');
    let origText = '';
    if (btn) {
        origText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Memproses...';
    }

    try {
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.tarikTabungan", {
            token: token,
            studentId: studentId,
            nominalTarik: nominal,
            keperluan: keperluan
        });

        if (res && res.success) {
            if (typeof showToast === 'function') showToast(`✅ ${res.message}`);
            else alert(res.message);
            closeModalTarikTabungan();
            loadTabunganDashboardData(true);
        } else {
            alert("Gagal penarikan: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        console.error("[SUBMIT TARIK ERROR]", e);
        alert("Error: " + e.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origText;
        }
    }
}
window.submitTarikTabungan = submitTarikTabungan;

// ==================== MODAL SET LIMIT & KUNCI KARTU ====================

function openModalSetLimitTabungan(studentId, currentLimit, isLocked) {
    const modal = document.getElementById('modal-set-limit-tabungan');
    const idInp = document.getElementById('set-limit-student-id');
    const sub = document.getElementById('set-limit-modal-subtitle');
    const limitInp = document.getElementById('set-limit-input-nominal');
    const lockedInp = document.getElementById('set-limit-input-locked');

    if (!modal) return;

    const acc = (ASNTabunganData.accounts || []).find(a => a.studentId === studentId);
    if (idInp) idInp.value = studentId;
    if (sub) sub.innerText = `Santri: ${acc ? acc.studentName : studentId}`;
    if (limitInp) limitInp.value = currentLimit !== undefined ? currentLimit : 25000;
    if (lockedInp) lockedInp.checked = !!isLocked;

    modal.classList.remove('hidden');
}
window.openModalSetLimitTabungan = openModalSetLimitTabungan;

function closeModalSetLimitTabungan() {
    const modal = document.getElementById('modal-set-limit-tabungan');
    if (modal) modal.classList.add('hidden');
}
window.closeModalSetLimitTabungan = closeModalSetLimitTabungan;

async function submitUpdateLimitTabungan() {
    const studentId = document.getElementById('set-limit-student-id')?.value;
    const limitHarian = Number(document.getElementById('set-limit-input-nominal')?.value);
    const isLocked = document.getElementById('set-limit-input-locked')?.checked;

    if (!studentId) return;

    try {
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.updateLimitTabungan", {
            token: token,
            studentId: studentId,
            limitHarian: limitHarian,
            isLocked: isLocked
        });

        if (res && res.success) {
            if (typeof showToast === 'function') showToast("✅ Pengaturan kartu uang saku berhasil disimpan.");
            closeModalSetLimitTabungan();
            loadTabunganDashboardData(true);
        } else {
            alert("Gagal memperbarui limit: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        console.error("[SUBMIT UPDATE LIMIT ERROR]", e);
        alert("Error: " + e.message);
    }
}
window.submitUpdateLimitTabungan = submitUpdateLimitTabungan;

// ====================================================================
// SUB-MODUL POS KANTIN & KOPERASI CASHLESS
// ====================================================================

function initKantinCashlessPOS() {
    if (!ASNTabunganData.accounts || ASNTabunganData.accounts.length === 0) {
        loadTabunganDashboardData();
    }
    const input = document.getElementById('kantin-search-student-input');
    if (input) setTimeout(() => input.focus(), 150);
}
window.initKantinCashlessPOS = initKantinCashlessPOS;

function onKantinStudentSearch(query) {
    const q = String(query || "").trim().toLowerCase();
    const dropdown = document.getElementById('kantin-search-results');
    if (!dropdown) return;

    if (!q) {
        dropdown.classList.add('hidden');
        dropdown.innerHTML = '';
        return;
    }

    const accounts = ASNTabunganData.accounts || [];
    const matched = accounts.filter(a =>
        a.studentName.toLowerCase().includes(q) ||
        a.studentId.toLowerCase().includes(q)
    ).slice(0, 10);

    if (matched.length === 0) {
        dropdown.innerHTML = `<div class="p-3 text-center text-slate-400 text-xs">Santri tidak ditemukan.</div>`;
        dropdown.classList.remove('hidden');
        return;
    }

    dropdown.innerHTML = matched.map(a => `
        <div onclick="selectKantinStudent('${escapeHtml(a.studentId)}')"
            class="p-2.5 hover:bg-slate-50 dark:hover:bg-[#1a2533] cursor-pointer flex items-center justify-between">
            <div>
                <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(a.studentName)}</div>
                <div class="text-[10px] text-slate-400 font-mono">ID: ${escapeHtml(a.studentId)} • ${escapeHtml(a.program)}</div>
            </div>
            <div class="text-right">
                <span class="font-black text-emerald-600 text-xs">${formatRupiah(a.saldoTabungan)}</span>
                <span class="text-[9px] text-slate-400 block">${a.isLocked ? '🔒 Dikunci' : '✅ Aktif'}</span>
            </div>
        </div>
    `).join('');
    dropdown.classList.remove('hidden');
}
window.onKantinStudentSearch = onKantinStudentSearch;

function selectKantinStudent(studentId) {
    const dropdown = document.getElementById('kantin-search-results');
    const input = document.getElementById('kantin-search-student-input');
    if (dropdown) dropdown.classList.add('hidden');

    const acc = (ASNTabunganData.accounts || []).find(a => a.studentId === studentId);
    if (!acc) return;

    kantinActiveStudent = acc;
    if (input) input.value = `${acc.studentName} (${acc.studentId})`;

    // Update Visual Kartu
    const nameEl = document.getElementById('kantin-card-student-name');
    const infoEl = document.getElementById('kantin-card-student-info');
    const saldoEl = document.getElementById('kantin-card-student-saldo');
    const limitEl = document.getElementById('kantin-card-student-limit');

    if (nameEl) nameEl.innerText = acc.studentName;
    if (infoEl) infoEl.innerText = `NIS: ${acc.studentId} • Program: ${acc.program || 'Santri Aktif'}`;
    if (saldoEl) saldoEl.innerText = formatRupiah(acc.saldoTabungan);

    const sisaLimit = Math.max(0, acc.limitHarian - acc.totalJajanHariIni);
    if (limitEl) limitEl.innerText = acc.limitHarian > 0 ? formatRupiah(sisaLimit) : 'Tanpa Limit';

    // Focus ke nominal
    document.getElementById('kantin-input-nominal')?.focus();
}
window.selectKantinStudent = selectKantinStudent;

function setKantinNominal(nom) {
    const inp = document.getElementById('kantin-input-nominal');
    if (inp) {
        inp.value = nom;
        inp.focus();
    }
}
window.setKantinNominal = setKantinNominal;

async function submitKantinCashlessTransaction() {
    if (!kantinActiveStudent) {
        alert("Pilih atau scan kartu santri terlebih dahulu.");
        document.getElementById('kantin-search-student-input')?.focus();
        return;
    }

    const nominal = Number(document.getElementById('kantin-input-nominal')?.value) || 0;
    const namaBarang = document.getElementById('kantin-input-keterangan')?.value.trim() || 'Jajan Kantin';

    if (nominal <= 0) {
        alert("Masukkan nominal belanja yang valid.");
        document.getElementById('kantin-input-nominal')?.focus();
        return;
    }

    if (!confirm(`Konfirmasi Belanja Cashless:\nSantri: ${kantinActiveStudent.studentName}\nNominal: Rp ${nominal.toLocaleString("id-ID")}\nKeterangan: ${namaBarang}\n\nPotong saldo kartu santri sekarang?`)) {
        return;
    }

    const btn = document.getElementById('btn-submit-kantin-cashless');
    let origText = '';
    if (btn) {
        origText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Memproses Cashless...';
    }

    try {
        const token = (typeof getAdminSessionToken === 'function' ? getAdminSessionToken() : null) || "";
        const res = await apiPost("keuangan.transaksiKantin", {
            token: token,
            studentId: kantinActiveStudent.studentId,
            nominalBelanja: nominal,
            namaBarang: namaBarang
        });

        if (res && res.success) {
            alert(`✅ Transaksi Berhasil!\n${res.message}\nSisa kuota jajan hari ini: ${formatRupiah(res.sisaLimitHariIni)}.`);
            
            // Reset Form Belanja
            document.getElementById('kantin-input-nominal').value = '';
            document.getElementById('kantin-input-keterangan').value = '';

            // Update Kartu
            kantinActiveStudent.saldoTabungan = res.sisaSaldo;
            selectKantinStudent(kantinActiveStudent.studentId);

            // Refresh Background
            loadTabunganDashboardData(false);
        } else {
            alert("Transaksi Gagal: " + ((res && res.message) || "Terjadi kesalahan"));
        }
    } catch (e) {
        console.error("[SUBMIT KANTIN TRANSACTION ERROR]", e);
        alert("Error: " + e.message);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origText;
        }
    }
}
window.submitKantinCashlessTransaction = submitKantinCashlessTransaction;

