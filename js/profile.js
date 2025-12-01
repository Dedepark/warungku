// DOM Elements for Profile
const settingsBtn = document.getElementById('settingsBtn');
const aboutBtn = document.getElementById('aboutBtn');
const logoutBtn = document.getElementById('logoutBtn');

// Modal Elements
const settingsModal = document.getElementById('settingsModal');
const aboutModal = document.getElementById('aboutModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const closeAboutBtn = document.getElementById('closeAboutBtn');

// Settings Buttons
const installPwaBtn = document.getElementById('installPwaBtn');
const importItemsBtn = document.getElementById('importItemsBtn');
const exportItemsBtn = document.getElementById('exportItemsBtn');

// PWA Install Prompt
let deferredPrompt = null;

// Load profile
function loadProfile() {
    // Profile data is already loaded in loadUserData
}

// --- PERUBAHAN 6: Fungsi untuk membuka/menutup modal ---
function openSettingsModal() {
    if (settingsModal) {
        settingsModal.classList.remove('hide');
    }
}

function closeSettingsModal() {
    if (settingsModal) {
        settingsModal.classList.add('hide');
    }
}

function openAboutModal() {
    if (aboutModal) {
        aboutModal.classList.remove('hide');
    }
}

function closeAboutModal() {
    if (aboutModal) {
        aboutModal.classList.add('hide');
    }
}

// --- PERUBAHAN 7: Logika untuk tombol di Pengaturan ---

// Handle Install PWA
async function handleInstallPwa() {
    if (!deferredPrompt) {
        showToast('Aplikasi sudah diinstal atau tidak dapat diinstal di browser ini.', 'warning');
        return;
    }

    // Show the install prompt
    deferredPrompt.prompt();
    
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
        showToast('Aplikasi berhasil diinstal!', 'success');
    } else {
        showToast('Instalasi dibatalkan.', 'info');
    }
    
    // Clear the deferred prompt
    deferredPrompt = null;
}

// Handle Export Items
async function handleExportItems() {
    try {
        showLoading('exportItems'); // Tampilkan loading di tombol

        const { data: items, error } = await supabase
            .from('items')
            .select('*')
            .eq('user_id', currentUser.id);
        
        if (error) throw error;

        if (items.length === 0) {
            showToast('Tidak ada data barang yang bisa diekspor.', 'warning');
            return;
        }

        // Buat nama file dengan timestamp
        const now = new Date();
        const timestamp = now.toISOString().split('T')[0]; // YYYY-MM-DD
        const filename = `warungku_items_${timestamp}.json`;

        // Buat blob dari data JSON
        const jsonString = JSON.stringify(items, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });

        // Buat URL dan trigger download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast('Data barang berhasil diekspor!', 'success');

    } catch (error) {
        console.error('Error exporting items:', error);
        showToast('Gagal mengekspor data barang.', 'error');
    } finally {
        hideLoading('exportItems');
    }
}

// Handle Import Items
function handleImportItems() {
    // Buat input file yang tersembunyi
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            const importedItems = JSON.parse(text);

            // Validasi data
            if (!Array.isArray(importedItems)) {
                throw new Error('Format file tidak valid. Harus berupa array JSON.');
            }

            // Tampilkan konfirmasi
            const isConfirmed = confirm(`Anda akan mengimpor ${importedItems.length} barang. Data yang sudah ada dengan nama yang sama akan diperbarui. Lanjutkan?`);
            if (!isConfirmed) return;

            showLoading('importItems'); // Tampilkan loading di tombol

            // Loop dan upsert setiap item
            for (const item of importedItems) {
                // Validasi struktur item
                if (!item.name || item.cost == null || item.price == null || item.stock == null) {
                    console.warn('Item tidak valid, dilewati:', item);
                    continue;
                }

                // Cek apakah item sudah ada
                const { data: existingItem } = await supabase
                    .from('items')
                    .select('id')
                    .eq('user_id', currentUser.id)
                    .eq('name', item.name)
                    .single();

                if (existingItem) {
                    // Update item yang ada
                    const { error: updateError } = await supabase
                        .from('items')
                        .update({
                            cost: item.cost,
                            price: item.price,
                            stock: item.stock,
                            category: item.category || 'lainnya'
                        })
                        .eq('id', existingItem.id);
                    
                    if (updateError) {
                        console.error('Error updating item:', updateError);
                    }
                } else {
                    // Insert item baru
                    const { error: insertError } = await supabase
                        .from('items')
                        .insert({
                            user_id: currentUser.id,
                            name: item.name,
                            cost: item.cost,
                            price: item.price,
                            stock: item.stock,
                            category: item.category || 'lainnya'
                        });
                    
                    if (insertError) {
                        console.error('Error inserting item:', insertError);
                    }
                }
            }

            showToast(`Berhasil mengimpor ${importedItems.length} barang!`, 'success');
            
            // Reload halaman barang jika sedang dibuka
            const itemsScreen = document.getElementById('itemsScreen');
            if (itemsScreen && !itemsScreen.classList.contains('hide')) {
                if (typeof loadItems === 'function') {
                    loadItems();
                }
            }

        } catch (error) {
            console.error('Error importing items:', error);
            showToast('Gagal mengimpor data barang. Pastikan format file JSON benar.', 'error');
        } finally {
            hideLoading('importItems');
        }
    };

    // Trigger click pada input file
    input.click();
}

// --- PERUBAHAN 8: Inisialisasi Halaman Profil ---
document.addEventListener('DOMContentLoaded', () => {
    // Event listener untuk tombol Pengaturan
    if (settingsBtn) {
        settingsBtn.addEventListener('click', openSettingsModal);
    }

    // Event listener untuk tombol Tentang
    if (aboutBtn) {
        aboutBtn.addEventListener('click', openAboutModal);
    }
    
    // Event listener untuk tombol Keluar
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Event listener untuk tombol di dalam modal
    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', closeSettingsModal);
    }
    if (closeAboutBtn) {
        closeAboutBtn.addEventListener('click', closeAboutModal);
    }

    // Event listener untuk tombol di Pengaturan
    if (installPwaBtn) {
        installPwaBtn.addEventListener('click', handleInstallPwa);
    }
    if (importItemsBtn) {
        importItemsBtn.addEventListener('click', handleImportItems);
    }
    if (exportItemsBtn) {
        exportItemsBtn.addEventListener('click', handleExportItems);
    }

    // --- PERUBAHAN 9: Tangkap event beforeinstallprompt untuk PWA ---
    window.addEventListener('beforeinstallprompt', (e) => {
        // Prevent the mini-infobar from appearing on mobile
        e.preventDefault();
        // Stash the event so it can be triggered later.
        deferredPrompt = e;
    });
});